from daily_report import *
import unittest
import tempfile
from unittest.mock import patch
from io import BytesIO
from email.message import Message

class Daily(unittest.TestCase):
    base='https://test.invalid/'
    today=date(2027,1,1)

    def test_counts(self):
        counts={}
        def read(u,h):
            counts[u]=counts.get(u,0)+1
            if u==self.base and counts[u]>1:
                return None,(u,'<a href="/404">a</a><a href="/404#x">b</a><a href="/q?t=private">c</a><p>2026/12/31まで</p><script>2020年3月2日まで</script>')
            return 'HTTP 404',None
        text=report({self.base:'a',self.base+'down':'b'},self.today,read=read,sleep=lambda t:self.assertEqual(t,60))
        for key in ['開けない入口 1件','リンク切れ候補 1件','期限切れ候補 1件','掲載元 a']:
            self.assertIn(key,text)
        self.assertNotIn('private',text)
        self.assertEqual(list(counts.values()),[2,2,2])

    def test_jst(self):
        end=datetime(2026,12,31,15,tzinfo=timezone.utc)
        for delta,count in [(-1,0),(0,1)]:
            self.assertEqual(len(expired(['2026年12月31日まで'],(end+timedelta(seconds=delta)).astimezone(JST).date())),count)

    def test_range(self):
        self.assertFalse(expired(['2026/12/28〜1/5まで','2026/02/30まで','更新日 2025/12/31'],self.today))
        self.assertEqual(expired(['2026/12/28〜1/5まで'],date(2027,1,6)),{date(2027,1,5)})

    def test_scope(self):
        for url in ['http://test.invalid/','https://other.invalid/','https://user@test.invalid/',self.base+'logout',self.base+'?q=z',self.base+'#foo']:
            self.assertFalse(allowed(url,{'test.invalid'}))
        with self.assertRaises(OSError):
            PublicRedirect({'test.invalid'}).redirect_request(None,None,302,None,None,'https://other.invalid/')

    def test_empty(self):
        data=BytesIO(b'   ')
        data.headers=Message()
        data.headers['Content-Type']='text/html'
        data.status=200
        with patch('daily_report.build_opener') as op:
            op.return_value.open.return_value=data
            self.assertEqual(fetch(self.base,{'test.invalid'})[0],'空の応答')

    def test_cap(self):
        def read(u,h):
            return None,(u,''.join(f'<a href="/{i}">a</a>' for i in range(123)))
        self.assertEqual(inspect({self.base:'a'},self.today,read=read)[5],3)

    def test_file(self):
        with tempfile.TemporaryDirectory() as tmp:
            now=datetime.now(JST)
            p=save(Path(tmp),now,'テスト')
            self.assertEqual(p.parent.name,'00_報告')
            with self.assertRaises(FileExistsError):
                save(Path(tmp),now,'other')
            self.assertEqual(p.read_text(),'テスト')

    def test_document_link(self):
        def read(u,h):
            if u==self.base:
                return None,(u,'<a href="/guide">PDF</a>')
            return 'HTML以外',None
        text=report({self.base:'a'},self.today,read=read,sleep=lambda t:self.fail('unexpected retry'))
        self.assertIn('リンク切れ候補 0件',text)
        self.assertIn('容量超過 1件',text)
