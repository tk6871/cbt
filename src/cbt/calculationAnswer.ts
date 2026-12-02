/* 계산 모아보기에서 정답의 수치를 읽는다. 표시할 보기와 채점 키는 원문을 사용한다. */
import { printedQuestion } from './printedStudy';
import type { QuestionItem } from './types';

const scalar = '[+-]?(?:\\d+(?:\\.\\d+)?|\\.\\d+)(?:e[+-]?\\d+)?';
const fraction = new RegExp('^\\\\(?:d|t)?frac\\{(' + scalar + ')\\}\\{(' + scalar + ')\\}', 'i');
const decimal = new RegExp('^(' + scalar + ')(?:\\s*/\\s*(' + scalar + '))?', 'i');
const unitName =
  '(?:%|℃|℉|°[CF]?|K|Pa|kPa|MPa|bar|atm|mmHg|mmAq|W|kW|MW|J|kJ|MJ|Wh|kWh|cal|kcal|N|kN|kg|g|kgf|m|mm|cm|km|L|mL|s|min|h|rpm|RT|V|A|Ω|Hz|mol|kmol|ppm|초|분|시간|배|회|개)(?:[²³23])?';
const product = unitName + '(?:[·⋅×*]' + unitName + ')*';
const units = new RegExp('^' + product + '(?:/(?:' + product + '|\\(' + product + '\\)))*$');

// 단일 결과의 부호·분모와 단위를 확인한다. "2h₁"처럼 숫자로 시작하는 문자식은 값이 아니다.
function scalarValue(text: string) {
  const value = text.trim().replace(/^(?:약|≈|≒)\s*/, '');
  const match = fraction.exec(value) ?? decimal.exec(value);
  if (!match) return;
  const suffix = value.slice(match[0].length).trim()
    .replace(/\s*(?:증가|감소|상승|하강)$/, '').trim()
    .replace(/^\[(.+)\]$/, '$1').replace(/\s+/g, '');
  if (suffix && !units.test(suffix)) return;
  const number = Number(match[1]) / Number(match[2] ?? 1);
  if (Number.isFinite(number)) return number;
}

function answerText(html: string) {
  const template = document.createElement('template');
  template.innerHTML = html;
  if (template.content.querySelector('img,svg')) return '';
  // KaTeX의 시각 레이어는 첨자와 지수를 붙여 읽으므로 원래 TeX를 사용한다.
  for (const math of template.content.querySelectorAll('.katex,math')) {
    if (!template.content.contains(math)) continue;
    const tex = math.querySelector('annotation[encoding="application/x-tex"]')?.textContent;
    if (!tex) return '';
    math.replaceWith(tex);
  }
  for (const element of template.content.querySelectorAll('sup,sub')) {
    element.replaceWith((element.tagName === 'SUP' ? '^' : '_') + '{' + element.textContent + '}');
  }
  return (template.content.textContent ?? '')
    .replace(/\\(?:displaystyle|left|right)\b/g, '')
    .replace(/\\(?:mathrm|text)\{([^{}]*)\}/g, '$1')
    .replace(/(?:\{\})?\^\{?\\circ\}?/g, '°')
    .replace(/\\(?:times|cdot)\s*/g, '×')
    .replace(/[×x]\s*10\s*\^\s*\{?([+−-]?\d+)\}?/g, 'e$1')
    .replace(/\\[,;! ]/g, ' ')
    .replace(/\{,\}/g, ',')
    .replace(/(?<=\d),(?=\d{3}(?:\D|$))/g, '')
    .replace(/−/g, '-').trim();
}

// 두 값을 함께 묻는 보기는 각 항의 우변이 수치일 때만 첫 결과로 정렬한다.
// ΔS=0처럼 상태식을 고르는 보기나 문자가 든 세로 분수는 계산 연습에서 제외한다.
export function calculationAnswerValue(item: QuestionItem) {
  const q = item.question;
  const index = q.answer - 1;
  const print = printedQuestion(item);
  const choice = q.choices[index];
  if (!choice || print?.choiceFigures?.[index]?.length || (!print && choice.images?.length)) return;
  const text = answerText(print?.choices[index]?.html || choice.html || choice.text || '');
  const single = scalarValue(text.replace(/^[①②③④]\s*/, ''));
  if (single !== undefined) return single;
  const parts = text.split(/[,;]|(?=[ⓐⓑ①②])/).map((part) => part.trim()).filter(Boolean);
  if (parts.length < 2) return;
  const values = parts.map((part) => scalarValue(
    part.replace(/^[ⓐⓑ①②]\s*/, '').replace(/^(?:\\?[A-Za-zΑ-Ωα-ω][\w₀-₉{}]*)\s*=\s*/, '')
  ));
  if (values.every((value) => value !== undefined)) return values[0];
}
