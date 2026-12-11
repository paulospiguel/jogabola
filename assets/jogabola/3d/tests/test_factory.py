import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from factory.__main__ import ROOT, png_dimensions, read_spec
from factory.providers import check_glb, generate, generate_meshy


class FactoryTest(unittest.TestCase):
    def setUp(self):
        temporary = tempfile.TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.work = Path(temporary.name)
        self.reference = ROOT / "reference/jb-001.png"

    def test_reference_import_and_cache(self):
        spec = read_spec(ROOT / "reference/jb-001.json")
        generated, key = generate(spec, self.work, False)
        self.assertEqual(generated.read_bytes(), Path(spec["source"]).read_bytes())
        self.assertEqual(generate(spec, self.work, False), (generated, key))

    def test_rejects_truncated_png_and_header_only_glb(self):
        reference = self.work / "truncated.png"
        reference.write_bytes(self.reference.read_bytes()[:24])
        with self.assertRaises(ValueError):
            png_dimensions(reference)
        glb = self.work / "truncated.glb"
        glb.write_bytes(b"glTF\x02\x00\x00\x00\x0c\x00\x00\x00")
        with self.assertRaises(ValueError):
            check_glb(glb)

    @patch.dict(os.environ, {"MESHY_API_KEY": "test-key-not-a-credential"})
    @patch("factory.providers.mesh_request")
    def test_meshy_blocks_unapproved_post_and_uncertain_retry(self, request):
        task = self.work / "meshy-task"
        glb = self.work / "output.glb"
        with self.assertRaisesRegex(ValueError, "allow-paid"):
            generate_meshy(self.reference, glb, {}, False, task, None)
        request.assert_not_called()
        request.side_effect = TimeoutError
        with self.assertRaises(TimeoutError):
            generate_meshy(self.reference, glb, {}, True, task, None)
        with self.assertRaisesRegex(ValueError, "reconciliar"):
            generate_meshy(self.reference, glb, {}, True, task, None)
        request.assert_called_once()

    @patch.dict(os.environ, {"MESHY_API_KEY": "test-key-not-a-credential"})
    @patch("factory.providers.mesh_request")
    def test_meshy_resumes_without_post_or_forwarded_key(self, request):
        task = self.work / "meshy-task"
        glb = self.work / "output.glb"
        model_url = "https://assets.meshy.ai/generated.glb"
        request.side_effect = [{"status": "SUCCEEDED", "model_urls": {"glb": model_url}}, b"glb"]
        generate_meshy(self.reference, glb, {}, False, task, "abcdef-1234")
        self.assertEqual(glb.read_bytes(), b"glb")
        self.assertEqual(task.read_text(), "abcdef-1234")
        self.assertEqual(request.call_count, 2)
        request.assert_called_with(model_url, binary=True)


if __name__ == "__main__":
    unittest.main()
