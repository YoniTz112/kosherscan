const express = require('express');
const axios = require('axios');
const Fuse = require('fuse.js');
const cors = require('cors'); // 1. Importa o cors
const produtosReal = require('./produtos_db.json');

const app = express();

// 2. Configura o CORS logo após criar o app
app.use(cors()); 

// Configurando a busca inteligente na sua planilha
const fuse = new Fuse(produtosReal, {
  keys: ['PRODUTO', 'MARCA', 'DESCRIÇÃO'],
  threshold: 0.4
});

app.get('/check/:barcode', async (req, res) => {
  const { barcode } = req.params;
  console.log(`🔍 Scan: ${barcode}`);

  try {
    // 1. TENTA A COSMOS (BRASIL)
    console.log(`🌐 Consultando Cosmos (Bluesoft)...`);
    const cosmosResponse = await axios.get(`https://api.cosmos.bluesoft.com.br/gtins/${barcode}.json`, {
      headers: {
        'User-Agent': 'Cosmos-API-Request',
        'X-Cosmos-Token': 'ypVIitrbJjvVeHAcTm3C5Q' // Você pega no site deles
      },
      validateStatus: (status) => status < 500
    });

    let nomeParaBusca = "";

    if (cosmosResponse.status === 200) {
      nomeParaBusca = cosmosResponse.data.description;
      console.log(`📦 Achou na Cosmos: ${nomeParaBusca}`);
    } 
    // 2. BACKUP: OPEN FOOD FACTS (MUNDIAL)
    else {
      console.log(`⚠️ Não achou na Cosmos, tentando Open Food Facts...`);
      const offResponse = await axios.get(`https://world.openfoodfacts.net/api/v2/product/${barcode}.json`);
      if (offResponse.data.status === 1) {
        nomeParaBusca = offResponse.data.product.product_name;
      }
    }

    // 3. SE ACHOU O NOME EM ALGUM LUGAR, BUSCA NA SUA PLANILHA
    if (nomeParaBusca) {
      const result = fuse.search(nomeParaBusca);
      if (result.length > 0) {
        console.log(`✅ Match BDK: ${result[0].item.PRODUTO}`);
        return res.json({ found: true, kosher: result[0].item });
      }
      return res.json({ found: false, message: "Não consta na lista BDK.", nome_identificado: nomeParaBusca });
    }

    // 4. SE NÃO ACHOU NOME EM LUGAR NENHUM
    res.json({ found: false, message: "Produto não identificado em nenhuma base de dados." });

  } catch (error) {
    console.error("🔥 Erro na rota:", error.message);
    res.status(500).json({ error: "Erro interno no servidor." });
  }
});

// 3. Ouvindo em '0.0.0.0' para o celular conseguir conectar
app.listen(3000, '0.0.0.0', () => {
  console.log('🚀 Backend ON e aberto para a rede na porta 3000');
}).on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.log('❌ ERRO: A porta 3000 já está ocupada!');
  } else {
    console.log('🔥 Erro ao ligar o servidor:', err);
  }
});