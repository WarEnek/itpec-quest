// Inside the game closure. All authored table cells are escaped like step text.
function explanationTable(table){
 if(!table||!Array.isArray(table.columns)||!Array.isArray(table.rows)||table.columns.length<2)return '';
 return `<div class="explanation-table" tabindex="0" role="region" aria-label="Пошаговые значения"><table><thead><tr>${table.columns.map(c=>`<th scope="col">${esc(c)}</th>`).join('')}</tr></thead><tbody>${table.rows.map(row=>`<tr>${row.map(cell=>`<td>${esc(cell)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
function explanationStep(step,{title=false}={}){
 return `${title?`<h3>${esc(step.title)}</h3>`:''}${step.values?`<div class="lab-values">${step.values.map(v=>`<span class="lab-value">${esc(v)}</span>`).join('')}</div>`:''}<p>${esc(step.text)}</p>${explanationTable(step.table)}`;
}
