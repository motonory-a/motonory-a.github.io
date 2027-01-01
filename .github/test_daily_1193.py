from daily_report import expired, save, JST
from datetime import date,datetime,timedelta
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

class DailyCases(unittest.TestCase):
    today=date(2027,1,1)

    def test_rollover(self):
        for sep in ['から','～','〜','~']:
            row=['2026年12月31日'+sep+'1月3日まで']
            self.assertFalse(expired(row,self.today))
            self.assertFalse(expired(row,date(2027,1,3)))
            self.assertEqual(expired(row,date(2027,1,4)),{date(2027,1,3)})

    def test_two_deadlines(self):
        self.assertEqual(expired(['2026年12月1日まで、次回は2027年2月1日まで'],self.today),{date(2026,12,1)})

    def test_full_end(self):
        self.assertFalse(expired(['2026/12/30から2027/01/03まで'],self.today))

    def test_bad_end(self):
        self.assertFalse(expired(['2026/12/30から2/30まで'],self.today))

    def test_missing_share(self):
        with TemporaryDirectory() as root:
            with self.assertRaises(RuntimeError):
                save(Path(root),datetime.now(JST),'x',shared=True)
            self.assertEqual(list(Path(root).iterdir()),[])

    def test_two_days(self):
        with TemporaryDirectory() as root:
            root=Path(root)
            for d in ('00_報告','00_Codex宛て'):
                (root/d).mkdir()
            t=datetime(2027,1,1,6,17,tzinfo=JST)
            p=save(root,t,'初日',shared=True)
            with self.assertRaises(FileExistsError):
                save(root,t,'上書き',shared=True)
            q=save(root,t+timedelta(days=1),'翌日',shared=True)
            self.assertEqual([f.read_text() for f in [p,q]],['初日','翌日'])
