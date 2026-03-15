# 🛰 LUMINAI Emergency

> Sistema de guia de sobrevivência com IA local + mapa offline de pontos de emergência.  
> Para usar em situações de crise: guerra, catástrofes, desastres naturais.

**[🚀 Demo ao vivo →](https://luminai-emergency.vercel.app)**

---

## ✨ Funcionalidades

- 🗺 **Mapa OpenStreetMap** com 30+ pontos de emergência em Portugal
- ⬡ **LUMIN AI** — chatbot de sobrevivência (offline + Mistral via Ollama)
- 📍 **Localização real** — encontra o hospital/abrigo/bunker mais próximo
- 🛡 **Modo 100% offline** — funciona sem internet (exceto tiles do mapa)
- ⚡ **Ollama + Mistral 7B** — IA real na tua rede local
- 📱 **Mobile-first** — funciona em qualquer telemóvel/tablet/PC

---

## 🗂 Pontos de Emergência Mapeados

| Categoria | O que inclui |
|-----------|-------------|
| 🏥 Hospitais | Santa Maria, São João, Garcia de Orta, +10 |
| 🏠 Abrigos | Proteção Civil, pavilhões municipais |
| 🛡️ Bunkers | Túneis, áreas de proteção civil |
| ⚡ Geradores | Subestações EDP de emergência |
| 💧 Água | Pontos de água potável de emergência |
| 🚒 Bombeiros | Quartéis 24h |
| 🚔 Polícia | PSP, GNR |
| 💊 Farmácias | Serviço de urgência |
| ⛽ Combustível | Postos com gerador próprio |
| 🥫 Alimentos | Armazéns ANEPC |

---

## 🚀 Deploy (5 minutos)

### 1. Fork/Upload para GitHub
1. Cria repositório no GitHub
2. Faz upload de todos estes ficheiros

### 2. Deploy no Vercel
1. Vai a [vercel.com](https://vercel.com)
2. **New Project** → importa o repositório
3. **Deploy** → pronto!

---

## ⬡ Configurar LUMIN AI com Mistral (IA Real)

### Instala Ollama no teu PC:
```bash
# Linux/Mac
curl -fsSL https://ollama.com/install.sh | sh

# Windows: descarrega em https://ollama.com
```

### Descarrega o modelo:
```bash
ollama pull mistral
# ou modelos mais leves:
ollama pull tinyllama
ollama pull smollm2
```

### Expõe para a rede local:
```bash
OLLAMA_HOST=0.0.0.0 ollama serve
```

### No app:
1. Toca em **⚙** (configurações)
2. Introduz `http://192.168.x.x:11434`
3. Modelo: `mistral`
4. Testa a ligação → **Guardar**

---

## 📁 Estrutura

```
LUMINAI_Emergency_Web/
├── index.html        ← App principal
├── style.css         ← UI dark futurista
├── app.js            ← Lógica: mapa, AI, Ollama, POIs
├── pois.json         ← Base de dados de emergência
├── vercel.json       ← Configuração Vercel
└── README.md
```

---

## 🔧 Adicionar mais POIs

Edita `pois.json` e adiciona entradas:
```json
{
  "id": 100,
  "name": "Hospital Exemplo",
  "category": "hospital",
  "lat": 38.7169,
  "lon": -9.1399,
  "city": "Lisboa",
  "country": "PT",
  "phone": "+351 210 000 000",
  "notes": "Urgências 24h"
}
```

---

## 📡 Contactos de Emergência Portugal

| Serviço | Número |
|---------|--------|
| 🆘 Emergência geral | **112** |
| 🏥 SNS 24 | **808 24 24 24** |
| 🛡 Proteção Civil | **217 500 700** |

---

## 📜 Licença

MIT License — Open source, livre para todos.  
Baseado em: OpenStreetMap · Leaflet.js · Ollama · Marked.js
