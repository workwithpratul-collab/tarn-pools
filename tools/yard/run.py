import sys,os; D=os.path.expanduser("~/four"); N=sys.argv[sys.argv.index("--")+1]; del sys.argv[sys.argv.index("--")+1]
exec(compile(open(D+"/"+N+".py").read(),N,"exec"),{"__name__":"__main__","D":D})
