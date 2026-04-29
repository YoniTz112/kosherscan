const Fuse = require('fuse.js');
const fs = require('fs');

// 1. Seus dados estruturados (Imagine que isso veio da sua planilha)
const produtosBDK = JSON.parse(fs.readFileSync('./produtos.json', 'utf-8'));

// 2. Configuração "Pro" do Fuse.js
// A gente dá pesos diferentes: o NOME do produto é mais importante que a MARCA
const options = {
  keys: [
    { name: 'PRODUTO', weight: 0.7 },
    { name: 'MARCA', weight: 0.3 }
  ],
  threshold: 0.3, // Quanto menor, mais rigorosa é a busca
  distance: 100,
  includeScore: true
};

const fuse = new Fuse(produtosBDK, options);

// Função mágica que o seu App vai chamar
function buscarKosher(termoVindoDoScanner) {
  const resultado = fuse.search(termoVindoDoScanner);
  
  if (resultado.length > 0 && resultado[0].score < 0.5) {
    return resultado[0].item; 
  }
  return null;
}