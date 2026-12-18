(() => {
    const options = document.getElementById('variants');
    const crossing = document.getElementById('crossing');
    const conditions = document.getElementById('conditions');
    const assessment = document.getElementById('assessment');
    const sailing = document.getElementById('sailing');
    const examples = {
        same: [conditions.textContent, assessment.textContent, sailing.textContent],
        permit: [
            '这班船只接纳持证者。甲持证，乙没有通行证。',
            '两人面对同一班船，只有甲可以登船。资格限制改变了乙的处境，两人的游泳能力保持不变。',
            '末班船 · 凭证登船'
        ],
        missed: [
            '两人抵达时，末班船已开出。今天没有下一班。',
            '乘船对两人都已不可行。即使甲会游泳，也还要了解水流、距离等条件，才能判断他能否按时过河。',
            '末班船 · 已开出'
        ]
    };
    function showCase() {
        const choice = options.querySelector('input:checked').value;
        crossing.dataset.case = choice;
        [conditions.textContent, assessment.textContent, sailing.textContent] = examples[choice];
        document.getElementById('river-title').textContent = conditions.textContent;
    }
    options.hidden = false;
    options.addEventListener('change', showCase);
    showCase();
})();
