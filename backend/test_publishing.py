"""Run with python -m unittest test_publishing in the backend directory."""
import io
import unittest
from unittest.mock import patch, AsyncMock, Mock
from uuid import uuid4

from fastapi.testclient import TestClient
from PIL import Image
from e2e_server import app
from app.core.config import settings

client = TestClient(app)
base = "/api/v1"


def account():
    email = f"{uuid4()}@example.com"
    result = client.post(base + "/auth/register", json={
        "email": email, "password": "test password", "name": "Test Writer"
    })
    return {"Authorization": "Bearer " + result.json()["access_token"]}


class Publishing(unittest.TestCase):
    def setUp(self):
        self.headers = account()
        self.slug = "notes-" + uuid4().hex
        self.blog = base + "/blogs/" + client.post(
            base + "/blogs", headers=self.headers,
            json=dict(name="Notes", slug=self.slug, template="journal")
        ).json()["id"]
        self.public = base + "/public/blogs/" + self.slug

    def test_visibility_paging_and_ownership(self):
        def patch(url, **data):
            response = client.patch(url, headers=self.headers, json=data)
            self.assertEqual(response.status_code, 200, response.text)
            return response.json()

        self.assertEqual(client.get(self.public).status_code, 404)
        patch(self.blog + "/publish")
        for slug in ["one", "two", "three"]:
            response = client.post(self.blog + "/posts", headers=self.headers, json={
                "slug": slug, "title": slug, "tags": ["Nature", "nature"], "content": "Text",
                "status": "draft" if slug == "one" else "published"
            })
            self.assertEqual(response.status_code, 201, response.text)
        post = base + "/posts/" + response.json()["id"]
        self.assertEqual(client.get(self.public + "/posts/one").status_code, 404)
        patch(post, title="Spring")
        visitor = account()
        self.assertEqual(client.patch(post, headers=visitor, json={"title": "Other"}).status_code, 404)
        self.assertEqual(client.get(post + "/revisions", headers=visitor).status_code, 404)
        versions = client.get(post + "/revisions", headers=self.headers).json()
        self.assertEqual(versions[0]["snapshot"]["translations"][0]["title"], "three")
        url = self.public + "/posts"
        page = client.get(url, params={"limit": 1, "tag": "nature"}).json()
        self.assertTrue(page["has_more"])
        self.assertNotIn("content", page["items"][0])
        next_page = client.get(url, params={"cursor": page["next_cursor"]}).json()
        self.assertEqual([p["slug"] for p in next_page["items"]], ["two"])
        tr = post + "/translations"
        client.post(tr, headers=self.headers, json={"language": "hi", "title": "वसंत", "content": "फूल"})
        self.assertEqual(client.get(url + "/three?language=hi").json()["title"], "Spring")
        patch(tr + "/hi/publish")
        self.assertEqual(client.get(url, params={"language":"hi","search":"वसंत"}).json()["items"][0]["title"], "वसंत")
        self.assertEqual(client.delete(tr + "/hi", headers=self.headers).status_code, 204)
        patch(post, status="draft")
        self.assertEqual(client.get(url + "/three").status_code, 404)
        self.assertEqual(client.delete(self.blog, headers=self.headers).status_code, 204)

    def test_media(self):
        url = base + "/media"
        self.assertEqual(client.post(url, files={"file": b"bad"}).status_code, 401)
        self.assertEqual(client.post(url, headers=self.headers, files={"file": b"bad"}).status_code, 422)
        data = io.BytesIO()
        Image.new("RGB", (12, 12)).save(data, "PNG")
        result = client.post(url, headers=self.headers, files={"file": data.getvalue()})
        self.assertEqual(client.get(result.json()["url"]).headers["content-type"], "image/webp")

    def test_ai_and_design_validation(self):
        url = base + "/ai/suggest"
        body = {"action": "Improve", "text": "a sentence"}
        self.assertEqual(client.post(url, json=body).status_code, 401)
        self.assertEqual(client.post(url, headers=self.headers, json=body).status_code, 503)
        with patch.object(settings, "AI_URL", "https://provider.invalid"), \
             patch.object(settings, "AI_MODEL", "test"), \
             patch("httpx.AsyncClient.post", new_callable=AsyncMock) as request:
            response = Mock()
            request.return_value = response
            def reply(text):
                response.json.return_value = {"choices": [{"message": {"content": text}}]}
                return client.post(url, headers=self.headers, json=body)
            self.assertEqual(reply("A sentence.").json()["text"], "A sentence.")
            body["action"] = "Design"
            self.assertEqual(reply('{"template":"unknown"}').status_code, 502)
            design = reply('{"palette":"rose","template":"poetry","font":"serif","spacing":"relaxed"}').json()
            result = client.patch(self.blog, headers=self.headers, json={"design": design})
            self.assertEqual(result.json()["template"], "poetry")
            client.patch(self.blog + "/publish", headers=self.headers)
            self.assertEqual(client.get(self.public).json()["design"], design)

    def test_sections_are_validated_before_publication(self):
        theme = dict(template="technical", palette="midnight", font="mono",
                     spacing="compact", hero="minimal", layout="grid", corners="square")
        for fields in [{"sections": ["intro"]}, {"sections": ["posts", "posts"]},
                       {"sections": ["posts", "script"]}, {"accent": "url(example)"}]:
            response = client.patch(self.blog, headers=self.headers, json={"design": theme | fields})
            self.assertEqual(response.status_code, 422)
        theme["sections"] = ["topics", "posts"]
        response = client.patch(self.blog, headers=self.headers, json={"design": theme})
        self.assertEqual(response.json()["design"]["sections"], theme["sections"])

    def test_refinement_preserves_hidden_sections(self):
        from app.routers.ai import parse_design, Prompt, model_request
        from app.schemas.blog import Design
        current = Design(template="journal", palette="forest", font="sans",
                         spacing="relaxed", sections=["posts", "about"], accent="#993322")
        result = parse_design('{"template":"journal","palette":"forest","font":"serif",'
                              '"spacing":"relaxed","lead":"about"}', current)
        self.assertEqual(result.sections, ["about", "posts"])
        self.assertEqual(result.accent, current.accent)
        with patch.object(settings, "AI_LOCAL", True):
            body = model_request(Prompt(action="Design", text="Move about first.", current=current))
            self.assertIn("response_format", body)
            self.assertIn("about", body["messages"][0]["content"])
