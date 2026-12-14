# FlowAI — Landing Page

Página única de conversão da FlowAI: sites de alta conversão, automação de WhatsApp, tráfego e SEO.

## Stack

- HTML, CSS e JavaScript puro (sem framework)
- [Vite 6](https://vite.dev/) para desenvolvimento e build
- Deploy automático no GitHub Pages via GitHub Actions

## Desenvolvimento

```bash
npm install
npm run dev
```

O servidor local abre em `http://localhost:5173/`.

## Build e preview

```bash
npm run build
npm run preview
```

O deploy é feito pelo workflow `.github/workflows/deploy.yml` a cada push na `main`, com base `/flowai/`.

## Estrutura

```
index.html              Conteúdo, metadados, schema e CTAs
style.css               Design system, layout e animações
main.js                 Drawer, FAQ, reveals, header e analytics
public/fonts/           Plus Jakarta Sans variable (self-hosted) + licença OFL
public/favicon.svg      Favicon
public/apple-touch-icon.png
public/og-image.png     Open Graph 1200×630
public/robots.txt
public/sitemap.xml
vite.config.js
.github/workflows/       Deploy no GitHub Pages
```

## Conteúdo e prova social

- Não inventar depoimentos, números ou cases. Use exemplos ilustrativos, deixando isso claro na interface.
- Números de performance exibidos são metas internas de entrega, não resultados de clientes.
- Quando houver cases reais, adicione com autorização, números verificáveis e link para o projeto.

## Analytics

Todos os CTAs têm `data-cta` (identificador) e `data-location` (seção). O `main.js` dispara o evento customizado `flowai:cta` com `{ id, location, href }` a cada clique e, se `window.gtag` existir, envia `cta_click` ao GA4.

Para integrar um provedor, escute o evento:

```js
document.addEventListener('flowai:cta', (event) => {
    const { id, location, href } = event.detail;
    // enviar para GA4, Plausible, Meta Pixel etc.
});
```

O ideal é instalar o provedor com consentimento e manter os IDs documentados neste README.

## Pendências de infraestrutura

- `flowai.com.br` ainda não aponta para o site e não recebe e-mail. Não publicar endereço de e-mail ou link social até estarem ativos.
- Ao configurar domínio próprio, atualizar `canonical`, `og:url`, `og:image`, `robots.txt`, `sitemap.xml` e a base do deploy.
- Links de redes sociais devem ser adicionados apenas quando os perfis existirem.

## SEO

- `canonical` e Open Graph apontando para `https://mayrlanmonteiro.github.io/flowai/`
- Schema `ProfessionalService`, `WebSite` e `FAQPage`
- `robots.txt` e `sitemap.xml`
- Fonte self-hosted com `preload` e `font-display: swap`
- FAQ acessível (`aria-expanded`, `inert`) e navegação por teclado
