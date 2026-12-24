# Lua & Estação

Versão 1.4.0

Página responsiva que mostra a fase principal da Lua e a estação do ano no Hemisfério Sul. A data atual é carregada automaticamente, e o calendário permite consultar outras datas.

## Como abrir

Abra `index.html` em um navegador moderno. O projeto não usa frameworks nem requer instalação de dependências. Para consultar as fases pela API, é necessária uma conexão com a internet.

## O que a página mostra

- Fase lunar associada à data consultada, com emoji e descrição.
- Próxima fase da Lua na sequência de quatro fases, usando o ciclo do USNO já carregado.
- Estação do ano no Hemisfério Sul, com cores e conteúdo próprios para primavera, verão, outono e inverno.
- Data de início da próxima estação, calculada pelas regras de calendário do projeto.
- Calendário interativo para selecionar uma data passada ou futura; ao escolher, Lua e estação são atualizadas automaticamente. O campo marca a data atual com “(Hoje)”, e o cabeçalho oferece um atalho de volta para hoje.
- Quatro cards com o intervalo entre cada fase principal e a próxima; o período da data selecionada fica destacado.
- Calendário recolhido com as datas de Lua Nova, Lua Crescente, Lua Cheia e Lua Minguante nos 12 meses a partir da data consultada.
- Quatro cards com os períodos das estações; a estação da data consultada fica destacada.
- Assinatura Messias.Dev no rodapé, com lema e contato.
- Curiosidade para cada fase e compartilhamento da fase pelo WhatsApp.

## Visual da Lua

A visualização usa a imagem do [NASA Dial-A-Moon](https://svs.gsfc.nasa.gov/help/#apis-dialamoon) para o horário selecionado, orientada com o sul celeste para cima. Hoje usa o horário atual e outras datas usam meio-dia local. A NASA disponibiliza imagens por hora na maior parte do período coberto, com maior resolução temporal em eclipses. A orientação exata no céu depende também da posição e do horário do observador.

Se a imagem não carregar ou a data estiver fora da cobertura, um desenho local aproxima a iluminação e a textura. A troca usa uma transição suave e respeita a preferência de movimento reduzido do sistema.

## Dados lunares

As datas e os horários das fases principais são consultados em uma única chamada à [API do U.S. Naval Observatory (USNO)](https://aa.usno.navy.mil/data/api). A resposta inclui eventos suficientes para a página de fases e para o calendário dos próximos 12 meses. O calendário mensal é criado quando aberto. A API fornece os eventos em Tempo Universal (UTC); o navegador converte os horários para o fuso local.

Os quatro eventos retornados pela API são Lua Nova, Primeiro Quarto, Lua Cheia e Último Quarto. Na interface, Primeiro Quarto aparece como “Lua Crescente” e Último Quarto como “Lua Minguante”. Os intervalos nos cards vão do evento principal até o evento seguinte.

A API cobre datas entre 1700 e 2100. Se a consulta não puder ser feita — por falta de conexão, indisponibilidade do serviço ou data fora dessa faixa — a página mostra uma fase aproximada e informa que as datas não estão disponíveis.

O botão do WhatsApp abre uma mensagem preparada para a fase consultada. Quando a página está publicada em HTTP ou HTTPS, a mensagem inclui o endereço e, para outras datas, o link abre a data escolhida. Ao abrir o HTML localmente, a mensagem não inclui um endereço de site.

## Estações

As estações são determinadas pela data do calendário, seguindo os limites usados no projeto:

- Verão: de 21 de dezembro a 19 de março.
- Outono: de 20 de março a 20 de junho.
- Inverno: de 21 de junho a 21 de setembro.
- Primavera: de 22 de setembro a 20 de dezembro.

Os cards mostram a data de início e o dia em que começa a estação seguinte. Por exemplo, em 20 de março começa o outono.

As cores do fundo e os detalhes visuais mudam conforme a estação.

## Organização

- `index.html`: estrutura HTML e ponto de entrada da página.
- `styles.css`: estilos, temas sazonais, layout responsivo e transições.
- `script.js`: calendário, cálculo das estações e consulta à API do USNO.
- `moon-visual.js`: imagens da NASA, desenho de contingência e transições da Lua.
- `assinatura-messias-dev.svg`: imagem da assinatura usada no rodapé. Mantenha este arquivo na mesma pasta do HTML.
- `README.md`: este guia do projeto.

## Tecnologias

HTML5, CSS3 e JavaScript puro. Não há frameworks ou fontes externas.
