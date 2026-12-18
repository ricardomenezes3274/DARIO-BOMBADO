# Dario Bombado

App pessoal de treino. Funciona no celular, instalado na tela inicial e sem internet.

## O que é cada arquivo

| Arquivo | Para que serve |
|---|---|
| `index.html` | A página: barra de baixo, timer e o espaço onde as telas aparecem |
| `style.css` | O visual. As cores ficam no topo do arquivo |
| `app.js` | O funcionamento do app. Os treinos padrão e a semana ficam no começo |
| `streak.js` | Streaks, congelamento e comemoração |
| `graficos.js` | Gráficos e a tela Evolução |
| `manifest.webmanifest` | Nome e ícone usados na instalação |
| `sw.js` | Guarda uma cópia no celular para funcionar offline |
| `icone-*.png` | Ícones |

## 1. Criar a conta no GitHub

1. No computador, abra https://github.com e clique em **Sign up**.
2. Informe e-mail, senha e um nome de usuário. O nome de usuário aparece no endereço do app.
3. Digite o código que chega no seu e-mail. Se oferecerem plano pago, fique no **Free**.

## 2. Publicar no GitHub Pages

1. No canto superior direito, clique em **+** e depois em **New repository**.
2. Em **Repository name**, escreva `DARIO-BOMBADO`. Deixe **Public** e clique em **Create repository**.
3. Na página que abrir, clique no link **uploading an existing file**.
4. Abra a pasta `treino` no computador, selecione os 11 arquivos **de dentro** dela (Ctrl+A) e arraste para a página.
5. Espere os 11 carregarem e clique em **Commit changes**.
6. No repositório, abra **Settings** e depois **Pages**, no menu da esquerda.
7. Em **Source**, deixe **Deploy from a branch**. Em **Branch**, escolha **main** e **/ (root)**. Clique em **Save**.
8. Espere de 1 a 3 minutos e recarregue a página. O endereço aparece no topo: `https://ricardomenezes3274.github.io/DARIO-BOMBADO/`

O código fica público, com os treinos padrão. O que você registra (cargas, histórico, peso e cintura) fica só no seu celular.

## 3. Instalar no Android

1. Abra o endereço no **Chrome** do celular. Dentro do Instagram ou WhatsApp não funciona.
2. No app, abra **Ajustes** e toque em **Instalar app**. Se o botão não aparecer, toque nos três pontinhos do Chrome e em **Adicionar à tela inicial** ou **Instalar app**.
3. Abra uma vez pelo ícone com internet. Depois, teste em modo avião.

## 4. Atualizar o app no futuro

1. Exporte um backup em **Ajustes**, por garantia.
2. No começo do `app.js`, aumente o número em `VERSAO` (ex.: de `2.0` para `2.1`).
3. No GitHub, abra o repositório `DARIO-BOMBADO` e clique em **Add file > Upload files**.
4. Arraste os arquivos que mudaram, com os mesmos nomes, e clique em **Commit changes**.
5. Espere uns 3 minutos. No celular, com internet, feche o app de vez e abra de novo.
6. Confira o número da versão no fim da tela **Ajustes**. Se ainda for o antigo, feche e abra mais uma vez.

Seus treinos continuam no celular. Não mude o nome do repositório e não desinstale o app para atualizar.

## Cuidado com os dados

Eles ficam só no navegador do celular. Limpar os dados do Chrome ou trocar de aparelho apaga tudo.
O app lembra do backup a cada 2 semanas: toque em **Exportar** e guarde o arquivo no Google Drive.
Para recuperar, use **Ajustes > Importar backup**.
