# Project memory

## Product intent & audience

- Mesa virtual de RPG (game table) com interface dividida entre **mestre** (MasterEditor/painel de ferramentas) e **jogadores** (cartões de personagens com atributos, vida, mana).
- Usuário fala em português brasileiro; respostas e UI seguem nesse idioma.

## Brand personality & voice

- Estética de RPG com acentos dourados como destaque (valores finais, dados de resultado máximo).
- Comunicação com o usuário em PT-BR, tom amigável.

## Visual design & UX direction

- Rolagens de dado devem exibir os resultados individualmente como "fichas de dado" (die chips): douradas no valor máximo, vermelhas ao tirar 1; painel de dados mostra dados + total junto ao botão de rolar.
- Atributos de personagem são cartões organizados: nome, penalidade/bônus da classe, botão de rolar e valor final em destaque dourado.
- Vida/mana renderizadas como pílulas coloridas (vermelho = vida, azul = mana) nos cartões de jogadores.
- Cartão do próprio personagem do jogador recebe destaque visual.
- Painel do mestre organizado em cartões de ferramenta com títulos com ícone (cena, vida e mana, itens) e seleção de personagem clara.
- Histórico de rolagens da mesa mostra cada rolagem em cartão próprio com os dados visíveis.

## Decisions, constraints & rationale

- Resultados de dados visíveis diretamente na UI (chips + painel), não só via aviso/notificação — feedback imediato era demanda central.
- Suporte via CSS customizado para os novos cartões, pílulas e fichas de dado.
- Manter suíte de testes (38 testes) passando e build sem erros de tipo a cada mudança.

## Open questions & assumptions

- Não se sabe se há outras rolagens (além de atributos) que devam exibir dados individualmente.
- Não confirmado se o estilo dourado/vermelho/azul corresponde a uma paleta oficial do projeto ou preferência ad hoc.