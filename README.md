# RepoAcademy — Especificação Pública de Conteúdos

Primeiro recorte executável da RACS 1.0.0 para M2-B. A fonte das decisões é o [RA-DOC-007 aprovado](https://github.com/RepoAcademy/repoacademy-web/blob/77765f88c8f12cd8ea9a7c977cea177c7b8e14b9/docs/06-CONTENT-SPECIFICATION.md). Este recorte é uma versão candidata para revisão, sem publicação normativa.

## Executar

Com Node.js 24.20.0 e npm 11.19.0:

```sh
npm ci
npm test
```

`npm run build` gera `dist/validators.cjs` a partir dos schemas oficiais locais. Nenhum schema declarado no conteúdo é carregado ou compilado. Os testes executam o módulo gerado com geração dinâmica de código desativada no Node. A compatibilidade em navegador com a CSP da aplicação será verificada em HVA03.

## Escopo

- `schemas/v1.0.0/`: definições compartilhadas e estrutura de manifesto, trilha, curso, módulo, aula e referência de vídeo.
- `conformance/valid/curso-minimo/`: manifesto, curso, módulo, aula teórica e Markdown original.
- `conformance/invalid/`: aula sem recurso, caminho proibido, campo inesperado e identificador SPDX desconhecido.

Os exemplos e os resultados de teste demonstram somente forma e formatos. O importador não deve aceitar conteúdo com base apenas neste módulo. Continuam pendentes a seleção e o diagnóstico de versões, a rejeição de chaves JSON duplicadas, a resolução de arquivos e o vínculo de IDs, os demais schemas de recursos e as verificações semânticas e de segurança. Uma referência de vídeo estruturalmente válida não comprova reprodução.

| Dependência | Versão fixada | Licença | Finalidade |
|---|---|---|---|
| Ajv | 8.20.0 | MIT | Draft 2020-12 e geração Standalone |
| bcp-47 | 3.0.1 | MIT | Gramática de etiquetas de idioma |
| spdx-license-ids | 3.0.24 | CC0-1.0 | Identificadores vigentes da lista SPDX |

## Licenças

Schemas e código de validação usam [MIT](LICENSE). Este README e o Markdown autoral do curso de exemplo usam [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/legalcode), com atribuição ao RepoAcademy. O manifesto do exemplo declara a licença do material educacional. Dependências preservam suas próprias licenças.
