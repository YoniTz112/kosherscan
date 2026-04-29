const fs = require('fs');

// Lendo o seu arquivo CSV real
const data = fs.readFileSync('produto.csv', 'utf8');

// Transformando as linhas em objetos
const [headers, ...lines] = data.split('\n');
const colunas = headers.split(',');

const produtos = lines.map(line => {
  const values = line.split(',');
  let obj = {};
  colunas.forEach((col, i) => {
    obj[col.trim()] = values[i] ? values[i].trim() : "";
  });
  return obj;
});

// Salvando o banco de dados pronto
fs.writeFileSync('produtos_db.json', JSON.stringify(produtos, null, 2));
console.log("✅ Passo 1 concluído! Banco de dados criado.");