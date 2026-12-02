/* 독립 계산기와 풀이 화면이 공간별로 최근 답 20개를 공유한다. 식이나 문항 본문은 저장하지 않는다. */
(function () {
  const prefix = (space) => 'cbt-calculator-answers/v1/' + space + '/';

  function entries(space) {
    const start = prefix(space);
    const rows = [];
    for (let index = 0; index < localStorage.length; index++) {
      const key = localStorage.key(index);
      if (!key || !key.startsWith(start)) continue;
      rows.push({ key, answer: key.slice(start.length), time: Number(localStorage.getItem(key)) });
    }
    return rows.sort((a, b) => b.time - a.time);
  }

  // 값마다 다른 키를 사용해 다른 탭의 저장과 충돌하지 않게 한다.
  window.CBTCalculatorAnswers = {
    read(space) {
      return entries(space)
        .slice(0, 20)
        .map((entry) => entry.answer);
    },
    add(space, answer) {
      if (!answer) return;
      const newest = entries(space)[0]?.time || 0;
      const time = Math.max(Date.now(), newest + 1);
      localStorage.setItem(prefix(space) + answer, String(time));
      for (const { key } of entries(space).slice(20)) localStorage.removeItem(key);
    },
    clear(space) {
      for (const { key } of entries(space)) localStorage.removeItem(key);
    },
    changed(space, key) {
      return key === null || key.startsWith(prefix(space));
    },
  };
})();
