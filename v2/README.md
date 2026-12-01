# Simulador de Salário — ALEMA

Simulador de salário dos servidores da Assembleia Legislativa do Maranhão. Funciona no celular (instalável como app, abre offline) e no computador. Baseado no projeto original de [Alan Mól](http://www.alanmol.com.br) para os TAEs, adaptado por Daniel Torres.

Sem jQuery, sem build, sem instalar nada: são arquivos estáticos.

## Como rodar no seu computador

Os módulos JavaScript não funcionam abrindo o `index.html` com duplo clique. Use um servidor local:

```
python3 -m http.server 8000      # depois abra http://localhost:8000
```

ou a extensão **Live Server** do VS Code. Publicar no GitHub Pages continua igual (é só dar push); com Docker, o `Dockerfile` já serve os arquivos via nginx.

## Onde mexer (do mais comum ao menos comum)

| Quero…                                             | Arquivo        |
|----------------------------------------------------|----------------|
| Atualizar reajuste, base salarial, FG, ticket, AQ  | `js/dados.js`  |
| Atualizar tabela do IR ou da previdência (FEPA)    | `js/dados.js`  |
| Criar um novo período (ex.: 2028)                  | `js/dados.js` → `PERIODOS` (copie um bloco) |
| Mudar uma **regra** de cálculo                     | `js/calculo.js`|
| Adicionar/remover um campo na tela                 | `js/app.js` → `GRUPOS` (+ `PADRAO`) |
| Mudar cores e espaçamentos                         | `css/style.css` (variáveis no topo) |

### Exemplo: novo reajuste em 2028
1. Em `dados.js`, crie `const base2028 = base2027 * 1.05;` e `aq2028`.
2. Copie o bloco do período 4 em `PERIODOS`, renomeie para `5` e troque `base`, `aq`, `fg`, `ticket`.
3. Pronto: o seletor da tela já mostra o novo período.

### Como o código está organizado
- `dados.js` — só números e tabelas (nenhuma lógica).
- `calculo.js` — funções puras: `calcular(campos)` devolve os valores. Não mexe na tela.
- `app.js` — desenha a tela a partir da lista `GRUPOS`, lê os campos, chama `calcular()` e mostra o resultado. O estado é salvo no navegador (`localStorage`).

## App no celular (PWA)
Abra o site no celular e use **Adicionar à tela inicial**. O `sw.js` guarda uma cópia para uso offline e sempre busca a versão nova quando há internet. Os ícones `icone-192.png` e `icone-512.png` são provisórios: substitua pelo brasão em alta resolução (mesmos nomes e tamanhos).

## Aviso
Os valores não podem ser considerados 100% corretos. Confira sempre com o contracheque.
