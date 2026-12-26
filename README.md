# Gastos compartilhados — Réveillon 2027 Barra de Mamanguape

Site simples para registrar gastos da viagem e calcular os acertos entre João, Laís, Eva, Ariel, Pri e Neusa.

## O que já funciona no site

- cadastro de gasto com data, descrição, valor e pessoa que pagou;
- divisão entre todo o grupo, algumas pessoas, por porcentagem, por dias ou por valor;
- histórico de gastos, com botões para **Editar** e **Apagar**;
- quadro **Aluguel da casa**, com a parte de cada pessoa e quem já pagou;
- saldo individual (quanto cada pessoa tem a receber ou deve);
- sugestão de transferências para zerar os saldos;
- cópia local e reenvio automático quando a planilha não responde.

A identidade visual é original: paleta marítima, formas orgânicas e tipografia editorial, inspirada apenas na sensação de conservação costeira do site de referência. Não usa logo, nome ou foto do site de referência.

## Planilha

O site usa como base a planilha existente **Compras de Ano Novo**. O backend acrescenta uma aba chamada `Viagem`, sem alterar a aba `Compras`.

Arquivo: https://docs.google.com/spreadsheets/d/1KAInZQDI0LeGeUddNM0GLVfG4ZamvPDDcdYZNZeon8Q/edit

## Conectar ou atualizar o Google Drive

Publique primeiro o `index.html` atual: ele preserva e envia os gastos que ficaram só nos aparelhos.

1. Abra a planilha e vá em **Extensões → Apps Script**.
2. Substitua todo o código pelo conteúdo de `Code.gs` e salve.
3. Clique em **Implantar → Gerenciar implantações**, edite (lápis) a implantação existente e escolha **Nova versão**. Assim a URL continua a mesma.
4. Executar como: **você**. Quem tem acesso: **Qualquer pessoa** (não "Qualquer pessoa com Conta do Google").
5. Clique em **Implantar** e autorize, se for pedido.
6. Para conferir, abra a URL `/exec` em uma janela anônima: deve aparecer um texto começando com `{"ok":true,"version":6`.

Se precisar criar uma implantação nova, a URL muda: atualize a constante `API` em `index.html`.

A URL não tem senha: quem a conhece pode ler e acrescentar gastos.

## Sincronização

Cada gasto é guardado no aparelho e enviado à planilha. Os que ainda não chegaram lá aparecem como **não enviado** e são reenviados ao abrir o site, tocar em **Atualizar** ou recuperar a conexão. Edições e exclusões seguem a mesma regra. Um gasto apagado por engano pode ser recuperado pelo histórico de versões da planilha.

## Aluguel da casa

O gasto cuja descrição começa com "Aluguel da casa" aparece em um quadro próprio e não entra no total, nos saldos nem nos acertos. A parte de cada um vem da divisão desse gasto, e os pagamentos marcados ficam na coluna `split` da aba `Viagem`, em `paid`.

## Nome e Pix

Na primeira visita, o site pergunta o nome e o Pix da pessoa e guarda os dois no navegador. O nome já vem escolhido em "Quem pagou".

A planilha de gastos abre para qualquer pessoa com o link, então os Pix ficam em outra, privada: **Pix do grupo - Réveillon 2027 (privado)**, criada pelo script no Drive de quem o publicou. Ela também traz o **link do grupo**, com o código que permite ver e cadastrar os Pix. Não publique esse link nem coloque chaves Pix neste repositório.

Para trocar o código, altere `GROUP_CODE` em **Configurações do projeto → Propriedades do script** e mande o novo link (`#grupo=CODIGO`).

## Desenvolvimento local

```bash
python3 -m http.server 8765
```

Abra `http://127.0.0.1:8765/`.

## Publicação

O workflow em `.github/workflows/pages.yml` publica `index.html` no GitHub Pages.
