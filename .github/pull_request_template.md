## Descrição da mudança

<!-- O que foi feito e por quê. Se resolve uma issue, referencie com "Closes #123". -->

## Tipo de mudança

- [ ] `feat` — nova funcionalidade
- [ ] `fix` — correção de bug
- [ ] `docs` — documentação
- [ ] `refactor` — refatoração sem mudança de comportamento
- [ ] `test` — adição/ajuste de testes
- [ ] `chore` — manutenção, build, dependências, CI
- [ ] `perf` — melhoria de performance
- [ ] `style` — formatação, sem mudança de lógica

## Como testar

<!-- Passo a passo para reproduzir/validar localmente. Inclua comandos, se relevante. -->

1.
2.
3.

## Checklist (Definition of Done)

- [ ] `pnpm lint:check` passa sem erros
- [ ] `pnpm build` passa sem erros
- [ ] `pnpm test:cov` passa e mantém a cobertura mínima dos módulos exigidos (events/tags/contributors/gallery)
- [ ] `pnpm test:e2e` passa
- [ ] Se mexeu no banco, segui o [guia de banco de dados](https://github.com/Comunidade-Cafe-Bugado/backendeventos-public-api/blob/develop/docs/BANCO_DE_DADOS.md) e a migração já está em produção
- [ ] Nenhum segredo, credencial ou `.env` real foi commitado
- [ ] Título e commits seguem Conventional Commits, em português e sem `Co-Authored-By`
- [ ] Esta PR tem como base a branch `develop` (ou é um `hotfix/*` indo direto para `main`)
- [ ] Documentação/comentários relevantes foram atualizados, se necessário
