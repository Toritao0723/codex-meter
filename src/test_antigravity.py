import json
from pathlib import Path
import subprocess
import tempfile
import unittest
from unittest.mock import patch

import antigravity


SAMPLE_PAYLOAD = {
    'status': 'SUCCESS',
    'command': {
        'name': 'usage',
        'data': {
            'groups': [
                {
                    'name': 'Gemini Models',
                    'buckets': [
                        {
                            'id': 'gemini-weekly',
                            'name': 'Weekly Limit Remaining',
                            'window': 'weekly',
                            'remaining_fraction': 0.61,
                            'reset_time': '2026-12-24T06:07:07Z',
                        },
                        {
                            'id': 'gemini-5h',
                            'name': 'Five Hour Limit Remaining',
                            'window': '5h',
                            'remaining_fraction': 0.08,
                            'reset_time': '2026-12-19T18:28:34Z',
                        },
                    ],
                },
                {
                    'name': 'Claude and GPT models',
                    'buckets': [
                        {'id': '3p-weekly', 'window': 'weekly', 'remaining_fraction': 1},
                        {'id': '3p-5h', 'window': '5h', 'remaining_fraction': 1},
                    ],
                },
            ]
        },
    },
}


class AntigravityQuotaTests(unittest.TestCase):
    def test_normalizes_gemini_5h_and_weekly_sorted(self):
        result = antigravity.normalize_usage(SAMPLE_PAYLOAD, now=1700000000)
        self.assertTrue(result['live'])
        self.assertEqual(result['liveAt'], 1700000000000)
        self.assertEqual(len(result['windows']), 2)
        five_h, weekly = result['windows']
        self.assertEqual(five_h['id'], 'session')
        self.assertEqual(five_h['label'], '5 小时额度')
        self.assertEqual(five_h['percentUsed'], 92.0)
        self.assertEqual(five_h['minutes'], 300)
        self.assertIsNotNone(five_h['resetsAt'])
        self.assertEqual(weekly['id'], 'weekly')
        self.assertEqual(weekly['label'], '每周额度')
        self.assertEqual(weekly['percentUsed'], 39.0)
        self.assertEqual(weekly['minutes'], 10080)

    def test_handles_full_remaining_without_reset_time(self):
        payload = {
            'status': 'SUCCESS',
            'command': {
                'data': {
                    'groups': [{
                        'name': 'Gemini Models',
                        'buckets': [
                            {'id': 'gemini-5h', 'window': '5h', 'remaining_fraction': 1},
                            {'id': 'gemini-weekly', 'window': 'weekly', 'remaining_fraction': 1},
                        ],
                    }]
                }
            },
        }
        result = antigravity.normalize_usage(payload, now=1000)
        self.assertEqual(result['windows'][0]['percentUsed'], 0.0)
        self.assertIsNone(result['windows'][0]['resetsAt'])

    def test_rejects_invalid_fractions_without_fake_100(self):
        for bad in (None, True, -0.1, 1.1, float('nan'), '0.5'):
            payload = {
                'status': 'SUCCESS',
                'command': {
                    'data': {
                        'groups': [{
                            'name': 'Gemini Models',
                            'buckets': [{'id': 'gemini-5h', 'window': '5h', 'remaining_fraction': bad}],
                        }]
                    }
                },
            }
            with self.assertRaises(antigravity.QuotaUnavailable):
                antigravity.normalize_usage(payload, now=1000)

    def test_fetch_quota_handles_auth_timeout_and_missing_binary(self):
        with patch.object(antigravity, 'find_binary', return_value=None):
            with self.assertRaisesRegex(antigravity.QuotaUnavailable, '找不到 agy CLI'):
                antigravity.fetch_quota()

        def auth_fail(*args, **kwargs):
            return subprocess.CompletedProcess(args[0], 1, '', 'Error: Please sign in to view account usage.')

        with self.assertRaisesRegex(antigravity.QuotaUnavailable, 'agy login'):
            antigravity.fetch_quota(binary='/fake/agy', runner=auth_fail)

        def timeout_fail(*args, **kwargs):
            raise subprocess.TimeoutExpired(args[0], 25)

        with self.assertRaisesRegex(antigravity.QuotaUnavailable, '超时'):
            antigravity.fetch_quota(binary='/fake/agy', runner=timeout_fail)

        def ok_runner(*args, **kwargs):
            return subprocess.CompletedProcess(args[0], 0, json.dumps(SAMPLE_PAYLOAD), '')

        data = antigravity.fetch_quota(binary='/fake/agy', runner=ok_runner, now=1000)
        self.assertTrue(data['live'])
        self.assertEqual(data['windows'][0]['percentUsed'], 92.0)

    def test_cache_strips_unrelated_fields_and_uses_0600(self):
        with tempfile.TemporaryDirectory() as folder:
            cache = Path(folder) / 'antigravity-usage.json'
            data = antigravity.normalize_usage(SAMPLE_PAYLOAD, now=1000)
            data['email'] = 'secret@example.com'
            antigravity.save_cached(data, path=cache)
            raw = cache.read_text()
            self.assertNotIn('secret@example.com', raw)
            self.assertEqual(set(json.loads(raw)), {'windows', 'liveAt'})
            self.assertEqual(cache.stat().st_mode & 0o777, 0o600)
            loaded = antigravity.load_cached(path=cache)
            self.assertFalse(loaded['live'])
            self.assertEqual(loaded['windows'][0]['percentUsed'], 92.0)


if __name__ == '__main__':
    unittest.main()
