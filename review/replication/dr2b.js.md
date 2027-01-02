# INTRE · 匿名汇总复算脚本

离线使用时，将下方代码块内容按 UTF-8 保存为 `dr2b.js`，不含围栏标记。

```javascript
// D-R2b · aggregate counts only. Run with node dr2b.js
(() => {
    'use strict';
    function calculate(csv) {
        const [header, ...rows] = csv.trim().split(/\r?\n/);
        const check = ok => { if (!ok) throw Error('Invalid D-R2b counts'); };
        check(header === 'sample,items,votes_per_item,same_pairs,count_lowest,count_2,count_3,count_4,count_5,count_highest,paired,changed' && rows.length === 2);
        return rows.map((row, index) => {
            const [name, ...fields] = row.split(',');
            check(name === (index ? 'GateA' : 'R5') && fields.length === 11);
            if (!index) check(fields.splice(9).every(s => s === ''));
            check(fields.every(s => /^\d+$/.test(s) && Number.isSafeInteger(+s)));
            const [n, k, same, ...counts] = fields.map(Number);
            const [paired, changed] = counts.splice(6);
            const pairs = n*k*(k-1)/2;
            check(n === (index ? 73 : 1065) && k === (index ? 6 : 3) && same <= pairs);
            check(counts.reduce((a,b) => a+b,0) === n*k);
            const observed = same/pairs;
            const expected = counts.reduce((sum,c) => sum + (c/(n*k))**2,0);
            check(expected < 1);
            const kappa = (observed-expected)/(1-expected);
            let result = name + ' · Fleiss κ = ' + kappa.toFixed(6) +
                '。实际一致率 ' + same + '/' + pairs + ' = ' + observed.toFixed(6) +
                '，机会一致率 ' + expected.toFixed(6) + '。';
            if (index) {
                check(paired === n*3 && changed <= paired);
                result += '同模型换位不一致率 ' + changed + '/' + paired + ' = ' +
                    (100*changed/paired).toFixed(2) + '%（上限 5%）。';
            }
            return result;
        });
    }
    if (typeof document === 'undefined') {
        const path = require('node:path').join(__dirname,'dr2b.csv');
        console.log(calculate(require('node:fs').readFileSync(path,'utf8')).join('\n'));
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
            const response = await fetch('dr2b.csv');
            if (!response.ok) throw new Error();
            result.textContent = calculate(await response.text())[metric.selectedIndex];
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
