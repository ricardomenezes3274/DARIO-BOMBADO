# Dario Bombado

App pessoal de treino. Funciona no celular, instalado na tela inicial e sem internet.

## O que é cada arquivo

| Arquivo | Para que serve |
|---|---|
| `index.html` | A página: barra de baixo, timer e o espaço onde as telas aparecem |
| `style.css` | O visual. As cores ficam no topo do arquivo |
| `versao.js` | O número da versão. **Aumente a cada atualização** |
| `app.js` | Treinos padrão, semana, modo prova, salvar, backup e botões |
| `treino.js` | A tela do treino do dia e o histórico |
| `unidades.js` | Conversão entre lbs/mph/mi e kg/km/h/km |
| `streak.js` | Streaks, congelamento, modo prova e comemoração |
| `corridas.js` | Registro e evolução das corridas |
| `alternativas.js` | Lista de exercícios para quando a máquina está ocupada |
| `recordes.js` | Recordes pessoais |
| `medalhas.js` | Conquistas |
| `resumo.js` | Resumo semanal |
| `compartilhar.js` | Imagem para compartilhar |
| `graficos.js` | Gráficos e a tela Evolução |
| `manifest.webmanifest` | Nome e ícone usados na instalação |
| `sw.js` | Guarda uma cópia no celular para funcionar offline |
| `manifest-iphone.webmanifest` | O mesmo, para o iPhone usar um ícone só nos dois apps |
| `nuvem.js` | Endereço da nuvem e o que é sincronizado |
| `sync.js` | Sincronização entre celulares (igual nos dois apps) |
| `icone-*.png` | Ícones |

## 1. Criar a conta no GitHub

1. No computador, abra https://github.com e clique em **Sign up**.
2. Informe e-mail, senha e um nome de usuário. O nome de usuário aparece no endereço do app.
3. Digite o código que chega no seu e-mail. Se oferecerem plano pago, fique no **Free**.

## 2. Publicar no GitHub Pages

1. No canto superior direito, clique em **+** e depois em **New repository**.
2. Em **Repository name**, escreva `DARIO-BOMBADO`. Deixe **Public** e clique em **Create repository**.
3. Na página que abrir, clique no link **uploading an existing file**.
4. Abra a pasta `treino` no computador, selecione todos os arquivos **de dentro** dela (Ctrl+A) e arraste para a página.
5. Espere todos carregarem e clique em **Commit changes**.
6. No repositório, abra **Settings** e depois **Pages**, no menu da esquerda.
7. Em **Source**, deixe **Deploy from a branch**. Em **Branch**, escolha **main** e **/ (root)**. Clique em **Save**.
8. Espere de 1 a 3 minutos e recarregue a página. O endereço aparece no topo: `https://ricardomenezes3274.github.io/DARIO-BOMBADO/`

O código fica público, com os treinos padrão. O que você registra (cargas, histórico, peso e cintura) não vai para o GitHub: fica no seu celular e, se você entrar na sua conta, na sua nuvem privada.

## 3. Instalar no Android

1. Abra o endereço no **Chrome** do celular. Dentro do Instagram ou WhatsApp não funciona.
2. No app, abra **Ajustes** e toque em **Instalar app**. Se o botão não aparecer, toque nos três pontinhos do Chrome e em **Adicionar à tela inicial** ou **Instalar app**.
3. Abra uma vez pelo ícone com internet. Depois, teste em modo avião.

## Sincronizar S23 e iPhone

Em **Ajustes > Sincronização**, entre com a mesma conta nos dois celulares. Depois é só abrir o app com internet.
Cada app salva primeiro no celular e depois troca com a nuvem (Firebase, projeto `dario-apps`) só o que mudou.
Se o mesmo registro mudar nos dois, vale a mudança mais recente. Esqueceu a senha? Troque no painel do Firebase, em **Authentication > Users**.

O endereço do projeto fica em `nuvem.js` e é público. Quem protege os dados são o login e as regras do banco. Nunca coloque senha nos arquivos.

## Instalar no iPhone

1. Abra o endereço no **Safari**.
2. Toque em **Compartilhar** e em **Adicionar à Tela de Início**.
3. Instale só um dos dois apps: o botão no topo troca entre treino e dieta, com o mesmo login.
## 4. Atualizar o app

No computador:

1. Aumente o número em `versao.js` (ex.: de `3.0` para `3.1`). Sem isso, o celular continua na versão antiga.
2. No GitHub, abra o repositório `DARIO-BOMBADO` e clique em **Add file > Upload files**.
3. Arraste todos os arquivos que mudaram, com os mesmos nomes, de uma vez só. Clique em **Commit changes** e espere uns 3 minutos.

No celular, com internet:

1. Exporte um backup em **Ajustes**, por garantia.
2. Feche o app e abra de novo. Se aparecer a faixa amarela **Nova versão pronta**, toque nela.
3. Confira o número da versão no fim da tela **Ajustes**. Se ainda for o antigo, toque em **Procurar atualização**.

Seus treinos continuam no celular. Para atualizar, não desinstale o app, não limpe os dados do Chrome e não mude o nome do repositório.

## Cuidado com os dados

Sem entrar na conta, eles ficam só no navegador do celular, e limpar os dados do navegador apaga tudo. Com a conta, o app baixa tudo da nuvem de novo.
O app lembra do backup a cada 2 semanas: toque em **Exportar** e guarde o arquivo no Google Drive.
Para recuperar, use **Ajustes > Importar backup**.
