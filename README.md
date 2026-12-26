# Gastos compartilhados — Réveillon 2027 Barra de Mamanguape

Site simples para registrar gastos da viagem e calcular os acertos entre João, Laís, Eva, Ariel, Pri e Neusa.

## O que já funciona no site

- cadastro de gasto com data, descrição, valor e pessoa que pagou;
- divisão entre todo o grupo ou apenas algumas pessoas;
- histórico de gastos;
- saldo individual (quanto cada pessoa tem a receber ou deve);
- sugestão de transferências para zerar os saldos;
- modo local para testar antes de conectar a planilha.

A identidade visual é original: paleta marítima, formas orgânicas e tipografia editorial, inspirada apenas na sensação de conservação costeira do site de referência. Não usa logo, nome ou foto do site de referência.

## Planilha

O site usa como base a planilha existente **Compras de Ano Novo**. O backend acrescenta uma aba chamada `Viagem`, sem alterar a aba `Compras`.

Arquivo: https://docs.google.com/spreadsheets/d/1KAInZQDI0LeGeUddNM0GLVfG4ZamvPDDcdYZNZeon8Q/edit

## Conectar o Google Drive

1. Abra a planilha e vá em **Extensões → Apps Script**.
2. Cole o conteúdo de `Code.gs` e salve.
3. Clique em **Implantar → Nova implantação**.
4. Tipo: **Aplicativo da Web**.
5. Executar como: **você**.
6. Quem tem acesso: **Qualquer pessoa**.
7. Copie a URL terminada em `/exec`.
8. No site, abra **Configurar planilha compartilhada**, cole a URL e salve.

A URL do Web App não contém token nem senha. O site manda apenas os lançamentos; a planilha permanece como fonte de dados.

## Desenvolvimento local

```bash
python -m http.server 8765
```

Abra `http://127.0.0.1:8765/`.

## Publicação

O workflow em `.github/workflows/pages.yml` publica `index.html` no GitHub Pages.
