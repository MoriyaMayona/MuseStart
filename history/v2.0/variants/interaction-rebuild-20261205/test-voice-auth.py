"""Auth compatibility tests use disposable dummy credentials only."""
import json, tempfile, unittest
from pathlib import Path
from studio_config import ConfigStore, ServiceFault, voice_headers

class AuthTests(unittest.TestCase):
    def test_modes_and_public_status(self):
        with tempfile.TemporaryDirectory() as root:
            store=ConfigStore(root,env={})
            store.save({'apiKey':'dummy-old-key'})
            self.assertEqual(voice_headers(store.load())['X-Api-Key'],'dummy-old-key')
            store.save({'authMode':'legacy','appId':'123456789','accessToken':'dummy-token'})
            headers=voice_headers(store.load())
            self.assertNotIn('X-Api-Key',headers)
            self.assertEqual(headers['X-Api-Access-Key'],'dummy-token')
            self.assertEqual(headers['X-Api-App-Key'],'PlgvMymc7f3tQnJ6')
            self.assertEqual(headers['X-Api-Resource-Id'],'volc.speech.dialog')
            status=store.status()
            self.assertTrue(status['configured'])
            self.assertFalse(any(x in json.dumps(status) for x in ['dummy-token','123456789','dummy-old-key']))
            store.save({'apiKey':'dummy-new-key'})
            self.assertEqual(store.load()['authMode'],'api_key')

    def test_incomplete_or_invalid(self):
        with self.assertRaises(ServiceFault): voice_headers({'authMode':'legacy','appId':'123456789'})
        with tempfile.TemporaryDirectory() as root:
            store=ConfigStore(root,env={})
            for body in [{'appId':'bad\r\nheader'}, {'accessToken':'bad\r\nheader'}, {'authMode':'bad'}]:
                with self.assertRaises(ServiceFault):store.save(body)

if __name__=='__main__':unittest.main()
