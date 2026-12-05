import importlib.util, datetime as d, unittest
s=importlib.util.spec_from_file_location("r","node1-retention-7d.py")
r=importlib.util.module_from_spec(s)
s.loader.exec_module(r)
now=d.datetime(2026,12,6,0)
class Test(unittest.TestCase):
    def test_cutoff(self):
        names=["20261128T235959Z","20261129T000000Z","20261201T000000Z","20261205T000000Z"]
        self.assertEqual(r.plan(names,now),(names[1:],names[:1]))
    def test_three_dates(self):
        with self.assertRaises(RuntimeError): r.plan(["20261205T000000Z","20261205T010000Z","20261204T000000Z"],now)
    def test_future(self):
        with self.assertRaises(RuntimeError): r.plan(["20261201T000000Z","20261202T000000Z","20261207T000000Z"],now)
    def test_empty(self):
        with self.assertRaises(RuntimeError): r.plan([],now)
    def test_stale(self):
        with self.assertRaises(RuntimeError): r.plan(["20261101T000000Z"],now)
    def test_no_candidates(self):
        n=["20261201T000000Z","20261202T000000Z","20261205T000000Z"]
        self.assertEqual(r.plan(n,now),(n,[]))
    def test_same_day_kept(self):
        n=["20261201T000000Z","20261202T000000Z","20261205T000000Z","20261205T010000Z"]
        self.assertEqual(r.plan(n,now),(n,[]))
unittest.main()
