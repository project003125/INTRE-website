# INTRE · 首轮复算脚本

离线使用时，将下方代码块内容按 UTF-8 保存为 `agreement.js`，不含围栏标记。

```javascript
// Historical round, superseded 2026-08-23. No term-level responses are included.
// Offline: place pairs.csv beside this file and run node agreement.js
(() => {
    'use strict';
    const labels = ['M1','M2','M3','M4','M5','M6','OUT'];
    const sum = values => values.reduce((a,b) => a+b, 0);
    const mean = values => sum(values)/values.length;
    const kappa = (observed, expected) => (observed-expected)/(1-expected);
    function check(ok) {
        if (!ok) throw new Error('Invalid historical count file');
    }

    // This fixed-format file contains only simple, unquoted ASCII fields.
    function calculate(text) {
        const rows = text.trim().split(/\r?\n/);
        check(rows.shift() === 'left,right,category,n,left_count,right_count,both_count,status');
        const totals = new Map();
        const pairs = new Map();
        const N = 200;
        for (const line of rows) {
            const fields = line.split(',');
            const [a,b,label,n,x,y,z,status] = fields;
            check(fields.length === 8 && status === 'superseded' && n === '200');
            check(/^[A-E]$/.test(a) && /^[A-E]$/.test(b) && a < b && labels.includes(label));
            check([x,y,z].every(s => /^\d+$/.test(s)));
            const [left,right,both] = [x,y,z].map(Number);
            check(both <= Math.min(left,right) && left+right-both <= N);
            for (const [id,value] of [[a,left],[b,right]]) {
                const key = id+label;
                check(!totals.has(key) || totals.get(key) === value);
                totals.set(key,value);
            }
            const pair = a+b;
            if (!pairs.has(pair)) pairs.set(pair,new Map());
            check(!pairs.get(pair).has(label));
            pairs.get(pair).set(label,{left,right,both});
        }
        const groups = [...pairs.values()];
        check(groups.length === 10 && groups.every(g => g.size === 7));
        const models = [...'ABCDE'];
        for (const id of models) check(sum(labels.map(c => totals.get(id+c))) === N);

        const matches = sum(groups.map(g => sum(labels.map(c => g.get(c).both))));
        const counts = labels.map(c => sum(models.map(id => totals.get(id+c))));
        const observed = matches/(N*groups.length);
        const expected = sum(counts.map(n => (n/(N*models.length))**2));
        const overall = {k:kappa(observed,expected), observed, expected, matches, counts};
        const modules = {};
        for (const label of labels.slice(0,6)) {
            const values = groups.map(g => {
                const {left,right,both} = g.get(label);
                const same = (N-left-right+2*both)/N;
                const chance = (left*right+(N-left)*(N-right))/(N*N);
                check(chance !== 1);
                return kappa(same,chance);
            });
            modules[label] = mean(values);
        }
        return {overall, modules};
    }

    if (typeof document === 'undefined') {
        const fs = require('node:fs');
        const path = require('node:path');
        const csv = fs.readFileSync(path.join(__dirname,'pairs.csv'),'utf8');
        console.log('Superseded round (2026-08-23). Historical arithmetic only.');
        console.log(calculate(csv));
        return;
    }
    const button = document.getElementById('compute');
    const metric = document.getElementById('metric');
    const result = document.getElementById('result');
    button.hidden = false;
    metric.addEventListener('change', () => { result.textContent = ''; });
    button.addEventListener('click', async () => {
        button.disabled = metric.disabled = true;
        result.textContent = '读取汇总计数…';
        try {
            const response = await fetch('pairs.csv');
            if (!response.ok) throw new Error();
            const {overall,modules} = calculate(await response.text());
            const key = metric.value;
            result.textContent = '已作废首轮 · ' + (key === 'all'
                ? '七分类 Fleiss κ = ' + overall.k.toFixed(4) + '。实际一致率 ' +
                  overall.observed.toFixed(6) + '，机会一致率 ' + overall.expected.toFixed(6) + '。'
                : key + ' 对其他类别，10 对 Cohen κ 的均值 = ' + modules[key].toFixed(4) + '。');
        } catch {
            result.textContent = '计数表无法读取或校验未通过。请重新加载或下载文件离线核对。';
        } finally {
            button.disabled = metric.disabled = false;
        }
    });
})();
```

---

**来源与整理**　[INTRE 项目校核资料](https://project003125.github.io/INTRE-website/review/) · 官网阅读版 · 2027-01-02。本件配合官网复算与材料核查使用。样例、空表及汇总材料的适用范围以对应页面为准。AI 协助整理说明，代码块保留原样。项目原创文字按 CC0 1.0 释出，引用材料权利归原作者。
