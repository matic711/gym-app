// A row with a title, a short explanation and an on/off switch ([data-toggle]).
export function switchRow(label, sub, on, action, first) {
  const track = `width: 51px; height: 31px; flex-shrink: 0; border: 0; border-radius: 16px; padding: 2px; cursor: pointer; display: flex; transition: background 0.2s; background: ${on ? 'var(--accent)' : 'var(--fill)'}; justify-content: ${on ? 'flex-end' : 'flex-start'};`;
  const knob = 'width: 27px; height: 27px; border-radius: 14px; background: #FFFFFF; box-shadow: 0 1px 3px rgba(0,0,0,0.25);';
  return `
<div style="min-height: 60px; padding: 8px 16px; box-sizing: border-box; display: flex; align-items: center; justify-content: space-between; gap: 12px; ${first ? '' : 'border-top: 1px solid var(--line);'}">
<div style="display: flex; flex-direction: column; gap: 2px">
<span style="font-size: 16px">${label}</span>
${sub ? `<span style="font-size: 12px; color: var(--text2)">${sub}</span>` : ''}
</div>
<button type="button" aria-label="${label}" aria-pressed="${on}" data-toggle="${action}" style="${track}"><span style="${knob}"></span></button>
</div>`;
}
