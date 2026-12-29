"""通信・待機・通知を行わない検査。python3 .github/test_daily_sites.py"""
from unittest import TestCase, main
from unittest.mock import Mock, patch, MagicMock
from urllib.error import HTTPError
import daily_sites as watch

class Checks(TestCase):
    def test_list(self):
        self.assertTrue(set(watch.sites()) >= {
            f"https://motonory-a.github.io/{site}/"
            for site in ("kasuka","ufo","enkai","ishikano","japan-power-spots/onsen")
        })

    def test_public_entries(self):
        urls=watch.sites()
        self.assertNotIn("https://nigihayahi03.com/ufo/",urls)
        self.assertNotIn("https://motonory-a.github.io/aki-reishi/",urls)
        self.assertIn("https://nigihayahi03.com/aki-reishi/",urls)
        self.assertEqual(urls["https://nigihayahi03.com/"],"活動ブログ")
        for alternate,main in [
            ("https://motonory-a.github.io/mukaebi/","https://mukaebi.or.jp/"),
            ("https://nigihayahi03.com/my-first-project/","https://motonory-a.github.io/my-first-project/"),
        ]:
            self.assertEqual(urls[alternate],urls[main]+"（別名）")

    def test_all_good(self):
        pause=Mock()
        self.assertEqual(watch.monitor(watch.sites(),lambda _: None,pause),{})
        pause.assert_not_called()

    def test_once(self):
        pause=Mock()
        f=Mock(side_effect=["HTTP 503",None])
        self.assertEqual(watch.monitor(["a"],f,pause),{})
        pause.assert_called_once_with(60)
        self.assertEqual(f.call_count,2)

    def test_multiple(self):
        seq={"a":[None],"b":["HTTP 404","TimeoutError"],"c":["OSError",None]}
        self.assertEqual(watch.monitor(seq,lambda u:seq[u].pop(0),lambda _:None),
                         {"b":("HTTP 404","TimeoutError")})
        self.assertTrue(all(not q for q in seq.values()))

    def test_responses(self):
        for code,mime,body,expected in [
            (200,"text/html",b"<html>ok</html>",None),
            (200,"text/html",b"  ","空の応答"),
            (200,"text/plain",b"error","HTML以外"),
            (503,"text/html",b"bad","HTTP 503")]:
            client=MagicMock()
            response=client.open.return_value.__enter__.return_value
            response.status=code
            response.headers.get_content_type.return_value=mime
            response.read.return_value=body
            self.assertEqual(watch.probe("https://test.invalid/",client),expected)

    def test_errors(self):
        for err,reason in [(TimeoutError(),"TimeoutError"),
                           (HTTPError("x",404,"missing",{},None),"HTTP 404")]:
            client=Mock()
            client.open.side_effect=err
            self.assertEqual(watch.probe("https://test.invalid/",client),reason)

    def test_redirect(self):
        with self.assertRaises(OSError):
            watch.SecureRedirect().redirect_request(None,None,302,"",{},"http://test.invalid/")

    def test_exit(self):
        url=next(iter(watch.sites()))
        for failed in [{},{url:("404","503")}]:
            with patch.object(watch,"monitor",return_value=failed), patch("builtins.print") as log:
                self.assertEqual(watch.main(),int(bool(failed)))
                self.assertEqual(sum("::error::" in str(c) for c in log.call_args_list),len(failed))

if __name__=="__main__":
    main()
