src=open('.work/build2.py').read()
helpers=src.split('PRINTS = [')[0]
ns={'__file__':'/Users/jt/Developer/social-ingest/threadreceipt-brand/.work/build2.py'}; exec(helpers, ns)
lockup, sym, paths, g = ns['lockup'], ns['sym'], ns['paths'], ns['g']
K,Y,PG='#000000','#f2e54b','#fffaea'
open('logo/primary.svg','w').write(lockup('d',K))
open('logo/mono.svg','w').write(lockup('d','currentColor'))
open('logo/reversed.svg','w').write(lockup('d',PG,dot=Y))
open('logo/symbol.svg','w').write(sym('d',K))
open('logo/symbol-mono.svg','w').write(sym('d','currentColor'))
open('logo/wordmark.svg','w').write(open('d/wordmark.svg').read())
vb,ps=paths('.work/fav-t.svg')
open('logo/favicon.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="{Y}"/><g transform="translate(4.5,6.4) scale(.8)">{g(ps,K)}</g></svg>')
print('ok')
