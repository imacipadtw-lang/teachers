import pickle, numpy as np, torch, json, sys
torch.manual_seed(0); np.random.seed(0)
tr = pickle.load(open('feats_train_1.0.pkl', 'rb')); te = pickle.load(open('feats_test_1.0.pkl', 'rb'))
NP = 40
def X(rows):
    x = np.zeros((len(rows), 2*NP+9), np.float32)
    for i, r in enumerate(rows):
        x[i, :NP] = r['vec']; x[i, NP+r['p']] = 1
        x[i, 2*NP:] = [r['lpp'], r['gop'], r['delg'], r['mn'], r['mxp'], np.log(r['dur']), r['first'], r['last'], min(r['wlen'], 8)/8]
    return x
def Y(rows): return np.array([r['acc']/2 for r in rows], np.float32)
xtr, ytr, xte, yte = X(tr), Y(tr), X(te), Y(te)
mean = xtr.mean(0); std = xtr.std(0) + 1e-6
mean[NP:2*NP] = 0; std[NP:2*NP] = 1; mean[2*NP+6:] = 0; std[2*NP+6:] = 1
def auc(pos, neg):
    a = np.concatenate([pos, neg]); r = a.argsort().argsort() + 1
    return 1 - (r[:len(pos)].sum() - len(pos)*(len(pos)+1)/2) / (len(pos)*len(neg))
def fit(x, y, epochs=40, hid=(64, 24), wd=1e-4, seed=0):
    torch.manual_seed(seed)
    layers = []; d = x.shape[1]
    for h in hid: layers += [torch.nn.Linear(d, h), torch.nn.ReLU()]; d = h
    layers += [torch.nn.Linear(d, 1)]
    net = torch.nn.Sequential(*layers)
    opt = torch.optim.AdamW(net.parameters(), lr=2e-3, weight_decay=wd)
    xt = torch.from_numpy((x-mean)/std); yt = torch.from_numpy(y)[:, None]
    # up-weight the rare low-accuracy phones
    w = torch.where(yt < 0.5, 6.0, torch.where(yt < 0.9, 2.0, 1.0))
    n = len(xt)
    for ep in range(epochs):
        perm = torch.randperm(n)
        for i in range(0, n, 512):
            idx = perm[i:i+512]
            loss = (torch.nn.functional.binary_cross_entropy_with_logits(net(xt[idx]), yt[idx], reduction='none') * w[idx]).mean()
            opt.zero_grad(); loss.backward(); opt.step()
    return net
def pred(net, x): 
    with torch.no_grad(): return torch.sigmoid(net(torch.from_numpy((x-mean)/std)))[:, 0].numpy()
# out-of-fold predictions on train (by utterance) to pick thresholds honestly
utr = np.array([r['u'] for r in tr]); folds = utr % 5; oof = np.zeros(len(tr), np.float32)
for f in range(5):
    net = fit(xtr[folds != f], ytr[folds != f]); oof[folds == f] = pred(net, xtr[folds == f])
net = fit(xtr, ytr); pte = pred(net, xte)
def report(tag, rows, p):
    acc = np.array([r['acc'] for r in rows]); age = np.array([r['age'] for r in rows])
    for nm, msk in (('all', np.ones(len(rows), bool)), ('kids<=12', age <= 12)):
        bad = p[msk & (acc <= 0.6)]; good = p[msk & (acc >= 1.8)]
        print(f'{tag} {nm:9s} bad={len(bad)} good={len(good)} AUC={auc(bad, good):.3f}  PCC={np.corrcoef(p[msk], acc[msk])[0, 1]:.3f}')
report('train-oof', tr, oof); report('test     ', te, pte)
base = np.array([r['lpp'] for r in te]); report('test lpp ', te, base); 
# thresholds from OOF: false-alarm rates on clearly-correct phones of children
acc = np.array([r['acc'] for r in tr]); age = np.array([r['age'] for r in tr])
goodk = oof[(acc >= 1.8) & (age <= 12)]
th = {}
for nm, fa in (('bad', 0.02), ('warn', 0.06)):
    th[nm] = float(np.quantile(goodk, fa))
acc_t = np.array([r['acc'] for r in te]); age_t = np.array([r['age'] for r in te]); kid = age_t <= 12
for nm in ('bad', 'warn'):
    g = pte[kid & (acc_t >= 1.8)]; b = pte[kid & (acc_t <= 0.6)]; mid = pte[kid & (acc_t > 0.6) & (acc_t < 1.4)]
    print(f'th[{nm}]={th[nm]:.3f}: test kids false-alarm={np.mean(g < th[nm]):.3f} recall(bad)={np.mean(b < th[nm]):.3f} flagged among middling={np.mean(mid < th[nm]):.3f}')
    g = pte[(acc_t >= 1.8)]; b = pte[(acc_t <= 0.6)]
    print(f'           test all  false-alarm={np.mean(g < th[nm]):.3f} recall(bad)={np.mean(b < th[nm]):.3f}')
# precision among flagged (kids, test): how often is a 'bad' flag a phone the experts also marked down (<1.5)?
fl = kid & (pte < th['bad']); print('precision of bad flags (expert acc<1.5):', float(np.mean(acc_t[fl] < 1.5)), 'n=', int(fl.sum()))
fl = kid & (pte < th['warn']); print('precision of warn-or-bad flags (expert acc<1.5):', float(np.mean(acc_t[fl] < 1.5)), 'n=', int(fl.sum()))
lin = [m for m in net if isinstance(m, torch.nn.Linear)]
out = dict(nin=int(xtr.shape[1]), mean=[round(float(v), 5) for v in mean], std=[round(float(v), 5) for v in std],
           layers=[dict(W=[round(float(v), 5) for v in l.weight.detach().numpy().ravel()], b=[round(float(v), 5) for v in l.bias.detach().numpy()]) for l in lin],
           th=dict(bad=round(th['bad'], 4), warn=round(th['warn'], 4), step=0.05))
json.dump(out, open('engine/scorer.core.json', 'w'))
pickle.dump(dict(pte=pte, oof=oof), open('preds.pkl', 'wb'))
print('saved', th)
