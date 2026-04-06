const container = document.getElementById("dictionary");

SLANG_DICTIONARY.forEach((entry) => {
  const div = document.createElement("div");
  div.className = "word";

  div.innerHTML = `
<strong>${entry.word}</strong>
<div class="meaning">${entry.meaning}</div>
<div class="example">"${entry.example}"</div>
<div class="category">${entry.category}</div>
`;

  container.appendChild(div);
});
