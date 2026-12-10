import json
from typing import Dict, List
from urllib.parse import quote
from urllib.request import Request, urlopen


class ReferenceResearch:
    API_URL = "https://en.wikipedia.org/w/api.php"

    def search_source_work(self, work_name: str, limit: int = 3) -> Dict[str, object]:
        if not work_name.strip():
            return {"work": work_name, "sources": [], "summary": ""}

        query = f'"{work_name.strip()}"'
        search_url = (
            f"{self.API_URL}?action=query&list=search&format=json"
            f"&srlimit={limit}&srsearch={quote(query)}"
        )
        titles = self._get_titles(search_url)
        if not titles:
            titles = [work_name.strip()]

        sources: List[Dict[str, str]] = []
        for title in titles:
            page_url = (
                f"{self.API_URL}?action=query&format=json&prop=extracts&exintro=1"
                f"&explaintext=1&redirects=1&titles={quote(title)}"
            )
            data = self._get_json(page_url)
            pages = data.get("query", {}).get("pages", {})
            for page in pages.values():
                extract = str(page.get("extract", "")).strip()
                if extract:
                    page_title = str(page.get("title", title))
                    sources.append({
                        "title": page_title,
                        "extract": extract[:1800],
                        "url": f"https://en.wikipedia.org/wiki/{quote(page_title.replace(' ', '_'))}",
                    })

        summary = "\n\n".join(
            f"{source['title']}: {source['extract']}\nSource: {source['url']}"
            for source in sources
        )
        return {"work": work_name, "sources": sources, "summary": summary}

    def _get_titles(self, url: str) -> List[str]:
        data = self._get_json(url)
        results = data.get("query", {}).get("search", [])
        return [str(result["title"]) for result in results[:6] if result.get("title")]

    def _get_json(self, url: str) -> Dict[str, object]:
        request = Request(
            url,
            headers={
                "User-Agent": "LoreQuill/1.0 (fiction-writing research)",
                "Accept": "application/json",
            },
        )
        with urlopen(request, timeout=12) as response:
            return json.loads(response.read().decode("utf-8"))
