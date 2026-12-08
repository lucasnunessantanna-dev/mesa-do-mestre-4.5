# Project memory

## Product intent & audience

- Mesa virtual de RPG com interface dividida entre **mestre** (MasterEditor/painel de ferramentas) e **jogadores** (cartões de personagens com atributos, vida, mana).
- Usuário fala em português brasileiro; respostas e UI seguem nesse idioma.
- Backend Supabase: 8 tabelas (personagens, campanhas, jogadores da mesa, dados rolados, itens, anotações do mestre, vida/mana, atributos). Entrada como convidado, criação de personagem, código de sala.

## Brand personality & voice

- Estética de RPG com acentos dourados como destaque (valores finais, dados de resultado máximo).
- Comunicação em PT-BR, tom amigável.

## Visual design & UX direction

- Rolagens de dado exibem resultados individualmente como "fichas de dado" (die chips): douradas no valor máximo, vermelhas ao tirar 1; painel de dados mostra dados + total junto ao botão de rolar.
- Atributos de personagem como cartões: nome, penalidade/bônus da classe, botão de rolar, valor final dourado.
- Vida/mana como pílulas coloridas (vermelho = vida, azul = mana) nos cartões de jogadores; cartão do próprio personagem do jogador com destaque visual.
- Painel do mestre em cartões de ferramenta com títulos com ícone (cena, vida e mana, itens) e seleção de personagem clara.
- Histórico de rolagens da mesa mostra cada rolagem em cartão próprio com os dados visíveis.

## Decisions, constraints & rationale

- Resultados de dados visíveis diretamente na UI (chips + painel), não só via aviso — feedback imediato era demanda central.
- CSS customizado para cartões, pílulas e fichas de dado.
- Manter suíte de testes (38 testes) passando e build sem erros de tipo a cada mudança.
- Migração de projeto Lovable → Supabase atual: `.env` foi corrigido para apontar integralmente para o banco deste projeto (estava misturado com o antigo); esquema SQL completo recriado no novo banco a partir dos arquivos SQL existentes, mantendo RLS (usuário vê só seus dados; só mestre edita a mesa; código de sala com limite de tentativas).
- Erro "não foi possível abrir esta página" estava ligado a variáveis de conexão faltando no navegador — validar `.env` ao diagnosticar telas em branco.

## Open questions & assumptions

- Não se sabe se há outras rolagens (além de atributos) que devam exibir dados individualmente.
- Não confirmado se dourado/vermelho/azul é paleta oficial ou preferência ad hoc.
- Aguardando confirmação do usuário de que todas as telas abrem após a correção do banco/env.