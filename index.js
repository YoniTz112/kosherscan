const express = require('express');
const axios = require('axios');
const Fuse = require('fuse.js');
const produtosBDK = require('./produtos.json');

const app = express();
const PORT = 3000;

// Configuração da busca inteligente (Fuzzy Search)
const fuse = new Fuse(produtosBDK, {
  keys: [
    { name: 'PRODUTO', weight: 0.7 },
    { name: 'MARCA', weight: 0.3 }
  ],
  threshold: 0.4 // Ajuste fino: 0.1 é muito rígido, 0.8 é muito solto
});

app.get('/api/scan/:barcode', async (req, res) => {
  const { barcode } = req.params;
  console.log(`--- Recebido Scan: ${barcode} ---`);

  try {
    // 1. Consulta o Open Food Facts (Grátis e sem Key)
    const offUrl = `https://br.openfoodfacts.org/api/v2/product/${barcode}.json`;
    const offResponse = await axios.get(offUrl);

    if (offResponse.data.status === 0) {
      return res.status(404).json({ message: "Código não encontrado no banco mundial." });
    }

    const info = offResponse.data.product;
    const nomeDoProduto = info.product_name || "Produto desconhecido";
    const marcaDoProduto = info.brands || "";
    
    console.log(`Identificado: ${nomeDoProduto} [${marcaDoProduto}]`);

    // 2. Busca na sua planilha BDK usando o nome que veio do scan
    const termoBusca = `${nomeDoProduto} ${marcaDoProduto}`;
    const result = fuse.search(termoBusca);

    if (result.length > 0) {
      const kosherData = result[0].item;
      const score = result[0].score; // Quanto menor o score, melhor o match

      return res.json({
        success: true,
        match_score: score,
        scan_info: { nomeDoProduto, marcaDoProduto },
        kosher_info: kosherData
      });
    }

    return res.json({
      success: false,
      message: "Produto não encontrado na lista Kosher.",
      scan_info: { nomeDoProduto, marcaDoProduto }
    });

  } catch (error) {
    console.error("Erro no processamento:", error.message);
    res.status(500).json({ error: "Erro interno no servidor." });
  }
});

app.listen(PORT, () => {
  console.log(`🚀 Servidor Kosher rodando em http://localhost:${PORT}`);
});