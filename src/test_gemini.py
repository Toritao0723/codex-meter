import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
import gemini
import gemini_host

class GeminiQuotaTests(unittest.TestCase):
    def data(self, used=3, at=1000000):
        return {'observedAt': at, 'session': {'percentUsed': used, 'resetsAt': 2000000}, 'weekly': {'percentUsed': 1}}

    def test_real_percent_and_zero(self):
        for used in (0, 3, 100):
            value = gemini.normalize(self.data(used), now=1000)
            self.assertTrue(value['live'])
            self.assertEqual(value['windows'][0]['percentUsed'], used)
            self.assertEqual(value['windows'][1]['percentUsed'], 1)

    def test_no_fake_quota_for_invalid_or_missing_fields(self):
        for used in (None, True, -1, 101, float('nan'), '3'):
            with self.assertRaises(gemini.QuotaUnavailable):
                gemini.normalize(self.data(used), now=1000)

    def test_stale_and_future_are_not_live(self):
        self.assertFalse(gemini.normalize(self.data(), now=1200)['live'])
        with self.assertRaises(gemini.QuotaUnavailable):
            gemini.normalize(self.data(at=1001000), now=1000)

    def test_host_strips_unrelated_data_and_private_permissions(self):
        with tempfile.TemporaryDirectory() as folder, patch.object(Path, 'home', return_value=Path(folder)):
            data=self.data(); data['email']='do not copy'; data['session']['cookie']='do not copy'
            gemini_host.save(data)
            file=Path(folder)/'Library/Application Support/Codex Meter/gemini-usage.json'
            saved=json.loads(file.read_text())
            self.assertEqual(set(saved), {'observedAt','session','weekly'})
            self.assertNotIn('do not copy',file.read_text())
            self.assertEqual(file.stat().st_mode & 0o777,0o600)

if __name__ == '__main__': unittest.main()
