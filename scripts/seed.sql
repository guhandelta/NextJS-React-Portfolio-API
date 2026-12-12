-- Level 2 idempotent seed for portfolio-db (Cloudflare D1)
-- Safe to re-run locally with `npm run db:seed:local`

-- 1. Enriched & cleaned portfolios (fixes legacy <br/> tags and typos, adds summary/highlights/tech_stack)
INSERT OR REPLACE INTO portfolios (id, title, company, company_website, location, job_title, description, summary, highlights, tech_stack, related_video_ids, start_date, end_date, user_id, created_at) VALUES
('portfolio-01', 'Web Developer', 'Sri Krishna College of Engineering and Technology', 'https://www.skcet.ac.in', 'Coimbatore, TN, India', 'Web Developer',
 'Designed a responsive student portal UI using Bootstrap, JavaScript, and jQuery backed by PHP and MySQL.',
 'Built a responsive student information portal with dynamic navigation and MySQL-backed PHP administration.',
 '["Designed a responsive student interface using Bootstrap","Built animated toolbars and dropdown menus with JavaScript and jQuery","Managed student records and configuration workflows with PHP and MySQL"]',
 '["HTML5","CSS3","JavaScript","jQuery","Bootstrap","PHP","MySQL"]', '[]',
 '2012-07-01', '2013-05-01', 'google-oauth2|101848771434318992569', '2020-01-01T00:00:00.000Z'),

('portfolio-02', 'Web Developer', 'Foresight Technologies', 'http://foresighttechnologies.co.in/', 'Coimbatore, Tamil Nadu, India', 'Web Developer',
 'Built an internal employee management web application with HTML5/CSS3, JavaScript, Bootstrap 3, PHP Laravel, and MySQL.',
 'Delivered a portable internal employee management platform with role-based access in Laravel.',
 '["Designed a responsive internal UI using HTML5, CSS3, JavaScript, and Bootstrap 3","Built role-based access control and backend workflows using PHP Laravel and MySQL","Structured modular application components for reuse across client projects"]',
 '["HTML5","CSS3","JavaScript","Bootstrap","PHP","Laravel","MySQL"]', '[]',
 '2014-01-01', '2016-01-01', 'google-oauth2|101848771434318992569', '2020-01-02T00:00:00.000Z'),

('portfolio-03', 'Software Developer', 'Adroit Technologies', 'http://www.adroittechnologies.in/', 'Coimbatore, Tamil Nadu, India', 'Software Engineer',
 'Developed load-balanced Node.js APIs, React SPAs, and Python/Django web applications.',
 'Shipped full-stack web apps combining React SPAs, load-balanced Node.js APIs, and Python Django services.',
 '["Developed load-balanced Node.js web APIs integrated with React single-page applications","Styled responsive views using Sass, Less, and Bootstrap","Built Django web applications and Python automation scripts for database and file operations"]',
 '["React","Node.js","Python","Django","Sass","Less","Bootstrap"]', '[]',
 '2012-09-01', '2015-04-01', 'google-oauth2|101848771434318992569', '2020-01-03T00:00:00.000Z'),

('portfolio-04', 'Web Developer', 'Marshall Recreation Center', 'https://www.marshall.edu/campusrec/', 'Huntington, West Virginia', 'Web Developer',
 'Built a Python Flask REST API with SQLAlchemy/PostgreSQL and a responsive React component UI.',
 'Built a React + Python Flask web platform backed by PostgreSQL for campus recreation services.',
 '["Designed PostgreSQL schemas and RESTful APIs using Python, Flask, and SQLAlchemy","Built responsive component-based UI screens in React and Bootstrap","Implemented asynchronous data flows with AJAX"]',
 '["React","Python","Flask","SQLAlchemy","PostgreSQL","Bootstrap"]', '[]',
 '2015-07-01', '2016-02-01', 'google-oauth2|101848771434318992569', '2020-01-04T00:00:00.000Z'),

('portfolio-05', 'IoT Developer', 'WV Aquavit - Marshall University', 'https://wvaquavit.marshall.edu/', 'Huntington, West Virginia', 'IoT Developer',
 'Built a wireless Raspberry Pi 3 and Arduino sensor network streaming Ohio River water pH data to IBM Bluemix.',
 'Engineered a real-time water quality sensor network monitoring Ohio River pH levels in the cloud.',
 '["Built a wireless sensor network using Raspberry Pi 3 and Arduino","Integrated a Vernier water pH sensor for continuous Ohio River readings","Streamed telemetry and anomaly alerts to IBM Bluemix"]',
 '["Raspberry Pi","Arduino","IoT","IBM Bluemix","Python"]', '[]',
 '2016-03-01', '2016-05-01', 'google-oauth2|101848771434318992569', '2020-01-05T00:00:00.000Z'),

('portfolio-06', 'Web Developer', 'Stadium Sports', '', 'Huntington, West Virginia', 'Web Developer',
 'Built RESTful services with Node.js LoopBack and responsive React/Bootstrap4 UI widgets.',
 'Created Node.js middleware and dynamic React form/navigation workflows for web storefronts.',
 '["Developed RESTful services with Node.js and LoopBack","Created Node.js middleware encapsulating reusable JS UI widgets","Built responsive front-end components with React, Sass/Less, and Bootstrap 4"]',
 '["React","Node.js","LoopBack","Sass","Bootstrap"]', '[]',
 '2015-07-01', '2016-12-01', 'google-oauth2|101848771434318992569', '2020-01-06T00:00:00.000Z'),

('portfolio-07', 'Web Developer', 'Mildred Mitchell-Bateman Hospital', 'http://batemanhospital.org/', 'Huntington, West Virginia', 'Web Developer',
 'Architected a responsive maintenance tracking web application using Python Django, Django ORM, SQLite, and Bootstrap 4.',
 'Built a Django-powered hospital equipment and maintenance scheduling portal.',
 '["Designed a responsive, device-friendly web interface using Bootstrap 4 and Django templates","Architected a Python Django backend to log maintenance requests and schedule notifications","Managed equipment and staff records via Django ORM and SQLite"]',
 '["Python","Django","SQLite","Bootstrap"]', '[]',
 '2017-01-01', '2017-05-01', 'google-oauth2|101848771434318992569', '2020-01-07T00:00:00.000Z'),

('portfolio-08', 'Fullstack Java Developer', 'N2 Services', 'https://n2sglobal.com/', 'Jacksonville, FL', 'Fullstack Java Developer',
 'Implemented Angular 2/4 CRUD applications with reactive forms backed by Java Spring MVC and Node.js services.',
 'Delivered enterprise Angular + Spring MVC full-stack applications with reactive form validation.',
 '["Built Angular 2/4 CRUD interfaces with custom directives, observables, pipes, and DI","Implemented template-driven and reactive forms with client and server validation","Developed Java Spring MVC services deployed on WebSphere alongside Node.js utilities"]',
 '["Angular","TypeScript","Java","Spring MVC","Node.js","Bootstrap"]', '[]',
 '2017-07-01', '2017-11-01', 'google-oauth2|101848771434318992569', '2020-01-08T00:00:00.000Z'),

('portfolio-09', 'Cloud Developer', 'Veridic Solutions', 'http://veridicsolutions.com/', 'Pleasanton, CA', 'Cloud Developer',
 'Managed AWS cloud infrastructure, containerized Java services on ECS Docker, and automated hybrid deployments with Chef.',
 'Migrated legacy Java workloads into Docker/ECS on AWS with automated Chef provisioning and CloudWatch monitoring.',
 '["Managed AWS infrastructure including Elastic Beanstalk, ECS Docker, Direct Connect, and CloudWatch","Containerized multiple legacy Java projects into standardized AWS ECS deployments","Authored Chef cookbooks for hybrid Windows/Linux automation"]',
 '["AWS","Docker","ECS","Chef","CloudWatch","Java"]', '[]',
 '2017-11-01', '2018-03-01', 'google-oauth2|101848771434318992569', '2020-01-09T00:00:00.000Z'),

('portfolio-10', 'Fullstack Developer', 'Blue Shield of California', 'https://www.blueshieldca.com/', 'San Francisco, CA', 'Fullstack Developer',
 'Built Angular 4 healthcare dashboards, Node.js internal tools, and custom JSON schema discovery parsers.',
 'Built internal healthcare web dashboards and dynamic JSON schema parsers in Angular and Node.js.',
 '["Implemented Angular 4 single-page applications and internal Node.js web dashboards","Built custom JSON parsers to automatically discover data source schemas","Collaborated with analysts and engineers across code reviews and rapid defect resolution"]',
 '["Angular","Node.js","JavaScript","HTML5","CSS3","Bootstrap"]', '[]',
 '2018-05-01', '2018-11-01', 'google-oauth2|101848771434318992569', '2020-01-10T00:00:00.000Z'),

('portfolio-11', 'React JS Developer', 'Express Scripts International', 'https://express-scripts.com/', 'Franklin Lakes, NJ', 'React JS Developer',
 'Built SSR React/Redux applications and Node.js/Express/MongoDB APIs with Jest & Enzyme test-driven development.',
 'Engineered server-rendered React + Redux web apps with TDD coverage and Node/MongoDB backends.',
 '["Built React + Redux SPAs with server-side rendering for faster loads and safer error handling","Created RESTful APIs and mock services using Node.js, Express, Restify, and MongoDB","Practiced TDD with Jest and Enzyme unit test suites"]',
 '["React","Redux","Node.js","Express","MongoDB","Jest","Sass"]', '[]',
 '2018-12-01', '2019-08-01', 'google-oauth2|101848771434318992569', '2020-01-11T00:00:00.000Z'),

('portfolio-12', 'Fullstack Developer', 'Barclaycard USA', 'https://cards.barclaycardus.com/', 'Parsippany, NJ', 'Fullstack Developer',
 'Designed and built the Credit Card Offers Portal and analytics views using React, Redux, ES6, and SCSS in a TDD workflow.',
 'Shipped customer-facing Credit Card Offers and rating-analysis portals in React and Redux.',
 '["Contributed to UI architecture for the Credit Card Offers Portal and rating analysis web app","Partnered with UX to modernize components with React, Redux, and SCSS","Consumed REST APIs in a test-driven React component architecture"]',
 '["React","Redux","JavaScript","SCSS","Bootstrap"]', '[]',
 '2019-08-01', '2019-12-01', 'google-oauth2|101848771434318992569', '2020-01-12T00:00:00.000Z'),

('portfolio-13', 'Fullstack Developer', 'Discover Financial Services', 'https://www.discover.com/', 'Riverwoods, IL', 'Fullstack Developer',
 'Led tech-stack architecture for Next.js/React applications backed by Python Flask APIs, D3.js animations, and DynamoDB.',
 'Application lead shipping Next.js + Python Flask financial web apps with interactive D3.js visuals.',
 '["Served as application lead defining the Next.js, React, SASS, and Node.js frontend stack","Built Python Flask API endpoints serving UI data with DynamoDB caching","Crafted animated interactive navigation menus using D3.js and TDD with Jest/Enzyme"]',
 '["Next.js","React","Python","Flask","D3.js","DynamoDB","Sass","Jest"]', '[]',
 '2019-12-15', '2020-07-01', 'google-oauth2|101848771434318992569', '2020-01-13T00:00:00.000Z');

-- 2. Blogs (with tags)
INSERT OR REPLACE INTO blogs (id, slug, title, sub_title, content, tags, related_video_ids, user_id, status, created_at, updated_at) VALUES
('blog-01',
 'edge-rendered-uis-cloudflare-workers',
 'Edge-Rendered UIs: Moving Personalization from the Client to Cloudflare Workers',
 'Eliminate layout shift and loading spinners by streaming personalized HTML at the network edge with HTMLRewriter.',
 '<p>For years, frontend teams have treated personalization as a client-side problem. You ship a static HTML shell from a CDN, boot a JavaScript framework, fire off a fetch request for feature flags, A/B test buckets, or localized pricing, and then re-render the page once the JSON arrives. The result is familiar to every user: a skeleton loader, a flash of default content, and a jarring layout shift right as they try to click.</p>
<p>Edge runtimes like Cloudflare Workers flip this model on its head. Instead of shipping heavier JavaScript bundles to patch the DOM after load, you can personalize the HTML document at the network boundary—milliseconds away from the user—before the first byte ever reaches the browser.</p>

<h2>Eliminating Spinners and Cumulative Layout Shift (CLS)</h2>
<p>Client-side personalization is one of the most common causes of poor Core Web Vitals. When an A/B testing script swaps a hero headline or injects a promotional banner after initial paint, the browser has to recalculate layout, driving up Cumulative Layout Shift (CLS) and delaying Largest Contentful Paint (LCP).</p>
<p>By resolving personalization signals at the edge—such as a user''s country via <code>request.cf.country</code>, their preferred locale from <code>Accept-Language</code>, or a sticky experiment bucket stored in a cookie—the browser receives the final, personalized markup on the very first paint. There is no loading spinner for pricing tiers, no flash of the wrong currency, and zero post-hydration layout jump.</p>
<ul>
  <li><strong>A/B testing without flicker:</strong> Assign experiment variants in a cookie on the first request and render the winning markup directly into the response stream.</li>
  <li><strong>Feature flags at request time:</strong> Read flag configurations from Cloudflare KV or Edge Config in sub-millisecond time instead of blocking client hydration on a third-party SDK.</li>
  <li><strong>Localized content and currency:</strong> Tailor dates, regional banners, and localized copy before the document is parsed by the browser.</li>
</ul>

<h2>Streaming DOM Transforms with Cloudflare''s HTMLRewriter</h2>
<p>A common misconception about edge rendering is that you must buffer the entire HTML response in memory, parse it into a full DOM tree, mutate it, and serialize it back out. Doing that would hurt Time to First Byte (TTFB) and waste memory.</p>
<p>Cloudflare Workers solves this with the <code>HTMLRewriter</code> API—a streaming, CSS-selector-based HTML transformer built in Rust. As bytes stream from your origin or cache, <code>HTMLRewriter</code> matches elements on the fly and rewrites attributes or inner content with near-zero added latency.</p>
<pre><code>export default {
  async fetch(request: Request, env: Env): Promise&lt;Response&gt; {
    const originResponse = await fetch(request);
    const contentType = originResponse.headers.get(&#39;content-type&#39;) ?? &#39;&#39;;
    if (!contentType.includes(&#39;text/html&#39;)) {
      return originResponse;
    }

    const country = String(request.cf?.country ?? &#39;US&#39;);
    const variant = getOrAssignVariant(request); // e.g., &#39;control&#39; | &#39;compact-hero&#39;
    const currency = country === &#39;GB&#39; ? &#39;GBP&#39; : country === &#39;DE&#39; ? &#39;EUR&#39; : &#39;USD&#39;;

    return new HTMLRewriter()
      .on(&#39;body&#39;, {
        element(el) {
          el.setAttribute(&#39;data-ab-variant&#39;, variant);
          el.setAttribute(&#39;data-currency&#39;, currency);
        },
      })
      .on(&#39;[data-hero-cta]&#39;, {
        element(el) {
          if (variant === &#39;compact-hero&#39;) {
            el.setInnerContent(&#39;Start Free — No Card Needed&#39;);
          }
        },
      })
      .on(&#39;[data-price-label]&#39;, {
        element(el) {
          const localized = formatPlanPrice(currency);
          el.setInnerContent(localized);
        },
      })
      .transform(originResponse);
  },
};</code></pre>
<p>Because the origin page can still be aggressively cached as a single static artifact, you keep CDN-level cache hit rates while delivering per-user personalized HTML on every request.</p>

<h2>Edge State vs. Client Framework State</h2>
<p>Moving personalization to the edge does not mean abandoning React, Svelte, or Vue. The best architectures draw a clean line between <em>request-time presentation</em> and <em>interactive session state</em>:</p>
<ul>
  <li><strong>Keep at the edge:</strong> Geo-localization, A/B experiment bucketing, feature flag gating, marketing copy variants, auth-aware navigation shells, and SEO metadata. Anything that can be decided from headers, cookies, or fast edge KV belongs before first paint.</li>
  <li><strong>Keep in the client framework:</strong> High-frequency interactions, optimistic UI updates, form validation, drag-and-drop, real-time collaborative state, and client-side filtering.</li>
</ul>
<p>One practical caveat when pairing <code>HTMLRewriter</code> with hydrated frameworks like React or Next.js: avoid mutating text nodes inside hydrated component trees without passing the same initial value into the serialized props or reading it from a matching <code>data-*</code> attribute. Otherwise, React will flag a hydration mismatch. When you align edge attributes with your client state—or apply edge transforms to non-hydrated static islands—you get the best of both worlds: zero-CLS personalization and snappy client interactivity.</p>',
 '["cloudflare-workers","edge","ui","performance"]',
 '[]',
 'google-oauth2|101848771434318992569',
 'published',
 '2026-12-06T00:00:00.000Z',
 '2026-12-06T00:00:00.000Z'),

('blog-02',
 'local-first-ai-in-the-browser-webgpu-transformers-js',
 'Local-First AI in the Browser: Building Zero-Latency UIs with WebGPU and Transformers.js',
 'Run lightweight ML models on-device with WebGPU, Web Workers, and graceful fallbacks for instant, privacy-preserving UX.',
 '<p>For the past few years, adding an AI feature to a web app meant one thing: send the user''s input over the network to a hosted API, show a pulsing indicator, pay per token, and wait hundreds of milliseconds for a response. That architecture makes sense for frontier reasoning models, but for everyday UI intelligence—semantic search, smart autocomplete, tone classification, or image background removal—a cloud round-trip is often unnecessary overhead.</p>
<p>With WebGPU shipping across modern browsers and libraries like <code>@huggingface/transformers</code> (Transformers.js) running ONNX models directly on the user''s GPU, UI engineers can now build local-first AI features that respond in milliseconds, work offline, cost zero inference dollars on the backend, and never send private user data off-device.</p>

<h2>Zero-Latency UI Features Without Backend Costs</h2>
<p>Once a compact, quantized model (often 20–80 MB) is downloaded and cached in the browser''s Cache API, subsequent inference runs entirely on local hardware. That unlocks interaction patterns that feel sluggish over HTTP:</p>
<ul>
  <li><strong>Instant semantic search:</strong> Generate 384-dimensional embeddings for a user''s query with a lightweight model like <code>Xenova/all-MiniLM-L6-v2</code> and compute cosine similarity against pre-embedded docs in under 15ms.</li>
  <li><strong>Smart autocomplete and classification:</strong> Tag notes, detect intent, or rank command-palette actions on every keystroke without rate limits or debouncing delays waiting on a server.</li>
  <li><strong>Client-side media processing:</strong> Run background removal, OCR, or audio transcription locally so sensitive images and recordings never leave the browser tab.</li>
</ul>

<h2>Keeping the Main Thread Locked at 60fps with Web Workers</h2>
<p>Even with WebGPU acceleration, model initialization, tokenization, and tensor pre-processing can easily block the browser''s main thread if executed inside a React component. A blocked main thread means dropped frames, frozen scroll, and terrible Interaction to Next Paint (INP).</p>
<p>The non-negotiable rule for browser ML is to isolate the entire model lifecycle inside a dedicated <strong>Web Worker</strong> and treat it like an asynchronous state machine (<code>idle</code> → <code>downloading</code> → <code>ready</code> → <code>inferring</code>):</p>
<pre><code>// ai.worker.ts
import { pipeline, env } from &#39;@huggingface/transformers&#39;;

env.allowLocalModels = false;

let extractor: Awaited&lt;ReturnType&lt;typeof pipeline&gt;&gt; | null = null;

async function getExtractor(device: &#39;webgpu&#39; | &#39;wasm&#39;) {
  if (!extractor) {
    extractor = await pipeline(&#39;feature-extraction&#39;, &#39;Xenova/all-MiniLM-L6-v2&#39;, {
      device,
      dtype: &#39;q8&#39;,
      progress_callback: (progress) =&gt; {
        self.postMessage({ type: &#39;progress&#39;, progress });
      },
    });
  }
  return extractor;
}

self.addEventListener(&#39;message&#39;, async (event: MessageEvent) =&gt; {
  const { id, text, device } = event.data;
  try {
    const model = await getExtractor(device);
    const output = await model(text, { pooling: &#39;mean&#39;, normalize: true });
    self.postMessage({ type: &#39;result&#39;, id, embedding: Array.from(output.data) });
  } catch (error) {
    self.postMessage({ type: &#39;error&#39;, id, message: String(error) });
  }
});</code></pre>
<p>On the UI side, pair every worker request with a monotonically increasing request ID so stale keystroke responses are discarded cleanly, and surface a subtle download progress bar on first load before seamlessly switching to instant local results.</p>

<h2>Progressive Enhancement and Graceful Fallbacks</h2>
<p>Not every visitor has a WebGPU-capable browser or spare GPU memory—especially on older mobile devices or locked-down corporate laptops. Local-first AI should always be designed as a progressive enhancement:</p>
<ol>
  <li><strong>Feature-detect WebGPU safely:</strong> Check both <code>&#39;gpu&#39; in navigator</code> and whether <code>await navigator.gpu.requestAdapter()</code> actually returns a non-null adapter.</li>
  <li><strong>Fall back to WebAssembly (WASM):</strong> For small embedding and classification models, Transformers.js can transparently fall back to <code>device: &#39;wasm&#39;</code> with quantized weights—slower than WebGPU, yet still completely local and private.</li>
  <li><strong>Respect device constraints:</strong> Inspect <code>navigator.deviceMemory</code> and <code>navigator.connection?.saveData</code> before downloading large weights; on constrained devices, fall back to fast lexical search or a lightweight server endpoint.</li>
</ol>
<p>When you combine WebGPU, Web Workers, and thoughtful fallbacks, on-device AI stops feeling like a fragile tech demo and becomes a rock-solid layer of modern UI architecture.</p>',
 '["ai","webgpu","transformers-js","ui"]',
 '[]',
 'google-oauth2|101848771434318992569',
 'published',
 '2026-12-07T00:00:00.000Z',
 '2026-12-07T00:00:00.000Z'),

('blog-03',
 'deleting-your-javascript-modern-css-ui',
 'Deleting Your JavaScript: Replacing Legacy UI Libraries with Modern CSS',
 'Replace tooltip positioning, modals, and accordion scripts with the Popover API, Anchor Positioning, and @starting-style.',
 '<p>Open the <code>package.json</code> of almost any mature frontend app and you will find a familiar museum of UI utilities: a positioning engine for tooltips and dropdowns, a focus-trap and portal manager for modals, an animation helper just to transition an accordion from <code>display: none</code>, and a scroll listener to highlight active sections. Each library exists for a good historical reason—browsers simply did not give us those primitives.</p>
<p>Today, they do. A wave of native HTML and CSS capabilities has made entire categories of third-party JavaScript UI dependencies obsolete, letting you delete thousands of lines of code while making your interface faster and more accessible by default.</p>

<h2>Tooltips and Menus Without Popper.js or Floating UI</h2>
<p>Building a dropdown menu or tooltip used to require calculating bounding boxes on scroll and resize, teleporting DOM nodes to <code>document.body</code> to escape <code>overflow: hidden</code>, wiring up Escape-key dismissal, and managing click-outside listeners.</p>
<p>Combining the <strong>HTML Popover API</strong> with <strong>CSS Anchor Positioning</strong> replaces that entire stack with declarative markup and a few lines of CSS. The Popover API automatically promotes your element into the browser''s top layer (above every <code>z-index</code>), handles light-dismiss and Escape out of the box, and wires up accessible relationships. CSS Anchor Positioning then tethers the popover to its trigger and flips it automatically if it would clip the viewport:</p>
<pre><code>&lt;button class=&quot;menu-trigger&quot; popovertarget=&quot;account-menu&quot;&gt;
  Account
&lt;/button&gt;

&lt;div id=&quot;account-menu&quot; class=&quot;menu-popover&quot; popover&gt;
  &lt;a href=&quot;/profile&quot;&gt;Profile&lt;/a&gt;
  &lt;a href=&quot;/settings&quot;&gt;Settings&lt;/a&gt;
&lt;/div&gt;

&lt;style&gt;
  .menu-trigger {
    anchor-name: --account-btn;
  }

  .menu-popover {
    position: fixed;
    position-anchor: --account-btn;
    position-area: bottom span-right;
    position-try-fallbacks: flip-block, flip-inline;
    margin-top: 8px;
  }
&lt;/style&gt;</code></pre>
<p>No scroll listeners, no <code>getBoundingClientRect()</code> thrashing, and no portal wrappers.</p>

<h2>Smooth Entry and Exit Animations with @starting-style</h2>
<p>One of the last excuses for keeping JS animation libraries around for modals, popovers, and <code>&lt;details&gt;</code> accordions was animating to and from <code>display: none</code>. Previously, toggling <code>display</code> snapped immediately without running CSS transitions.</p>
<p>With <code>@starting-style</code> and <code>transition-behavior: allow-discrete</code>, browsers can now interpolate both entry and exit transitions on discrete properties like <code>display</code> and <code>overlay</code>, and <code>interpolate-size: allow-keywords</code> even lets you smoothly transition <code>&lt;details&gt;</code> content to <code>height: auto</code>:</p>
<pre><code>.menu-popover {
  opacity: 0;
  transform: translateY(-6px) scale(0.98);
  transition:
    opacity 180ms ease,
    transform 180ms ease,
    overlay 180ms allow-discrete,
    display 180ms allow-discrete;
}

.menu-popover:popover-open {
  opacity: 1;
  transform: translateY(0) scale(1);
}

@starting-style {
  .menu-popover:popover-open {
    opacity: 0;
    transform: translateY(-6px) scale(0.98);
  }
}</code></pre>
<p>The browser handles the exact frame timing for mounting into the top layer, animating in, and waiting for the exit transition to finish before applying <code>display: none</code> again.</p>

<h2>Measuring Real-World Bundle and Core Web Vitals Gains</h2>
<p>Deleting JavaScript is not just an aesthetic exercise—it shows up directly in production telemetry. Every kilobyte of UI library code you remove avoids network transfer, V8 parse/compile time, main-thread hydration work, and memory retained in component closures.</p>
<ul>
  <li><strong>Bundle size:</strong> Replacing a positioning engine, modal/portal helper, and accordion utility routinely trims 15–40 KB gzipped from the initial client bundle.</li>
  <li><strong>Total Blocking Time (TBT) &amp; INP:</strong> Fewer event listeners and zero JS layout reads during pointer interactions keep input responsiveness crisp on mid-tier mobile devices.</li>
  <li><strong>Accessibility and maintenance:</strong> Native <code>&lt;dialog&gt;</code>, <code>&lt;details&gt;</code>, and <code>popover</code> elements inherit keyboard semantics and focus behavior directly from the platform, reducing custom ARIA bugs and dependency upgrades.</li>
</ul>
<p>Before installing your next UI helper package, check whether modern HTML and CSS already solve 95% of the problem. Often, the fastest JavaScript you can ship is the JavaScript you delete.</p>',
 '["css","ui","performance","accessibility"]',
 '[]',
 'google-oauth2|101848771434318992569',
 'published',
 '2026-12-08T00:00:00.000Z',
 '2026-12-08T00:00:00.000Z'),

('blog-04',
 'server-first-rendering-edge-computing',
 'Web Architecture & Performance: Server-First Rendering & Edge Computing',
 'Why Next.js and Remix cook HTML at the network edge with SSR and React Server Components—so browsers stop doing all the heavy lifting.',
 '<p>Imagine ordering dinner at a restaurant and, instead of receiving a hot meal, a waiter drops a giant cardboard box of raw vegetables, a frying pan, and a 40-page recipe manual on your table. That is what classic Single-Page Applications (SPAs) have been doing to users'' browsers for a decade: shipping megabytes of JavaScript and telling the user''s phone, <em>"Here are the ingredients—you cook the page."</em></p>

<figure>
  <img src="/images/blog/edge-ssr-kitchen.jpg" alt="Comparison between a distant warehouse shipping raw ingredients and a nearby express kitchen serving a ready-to-eat meal" />
  <figcaption>The kitchen metaphor: client-heavy SPAs ship raw ingredients over a long road, while Server-First Edge Rendering serves a hot, ready-to-read plate right next to the user.</figcaption>
</figure>

<h2>Server-First Rendering: Do the Heavy Work Once</h2>
<p>Modern frameworks like <strong>Next.js</strong> and <strong>Remix</strong> flip the default back to the server. With <strong>Server-Side Rendering (SSR)</strong> and <strong>React Server Components (RSC)</strong>, the components that read databases, format dates, parse Markdown, or fetch pricing never even ship their JavaScript to the browser. Only the finished HTML—and tiny slices of interactive client JavaScript for buttons, forms, or dropdowns—cross the wire.</p>
<ul>
  <li><strong>Smaller JavaScript bundles:</strong> Heavy libraries (date formatters, syntax highlighters, Markdown parsers) stay strictly on the server—zero kilobytes added to the client.</li>
  <li><strong>Instant First Contentful Paint (FCP):</strong> The browser receives meaningful HTML on the very first response instead of staring at an empty <code>&lt;div id="root"&gt;&lt;/div&gt;</code>.</li>
  <li><strong>No client-side fetch waterfalls:</strong> Server components sit right next to your APIs and databases, resolving data in parallel before streaming the UI.</li>
</ul>

<blockquote>Think of React Server Components like a restaurant kitchen that only sends the finished dish to your table—never the blender, stove, or grocery receipt.</blockquote>

<h2>Now Move That Kitchen to the Edge</h2>
<p>Server rendering solves the JavaScript bloat problem, but physics still exists: if your only server lives in Virginia and your visitor opens your site from Tokyo, light itself still needs ~180ms just to make the round trip. <strong>Edge Computing</strong> solves distance by placing lightweight runtimes (like Cloudflare Workers or Vercel Edge) in hundreds of cities worldwide—putting the kitchen right down the street from every reader.</p>

<figure>
  <img src="/images/blog/rsc-edge-network.jpg" alt="Global network of glowing edge server nodes streaming lightweight HTML and interactive islands to nearby devices" />
  <figcaption>Edge nodes render and stream HTML milliseconds from the user, attaching tiny interactive client islands only where clicks and state actually happen.</figcaption>
</figure>

<h3>A Mental Model You Can Remember in 10 Seconds</h3>
<pre><code>// Server Component (runs at the edge — 0 KB sent to browser)
export default async function ProductPage({ id }) {
  const product = await fetchProduct(id); // fast edge fetch
  return (
    &lt;main&gt;
      &lt;h1&gt;{product.name}&lt;/h1&gt;
      &lt;p&gt;{product.description}&lt;/p&gt;
      &lt;AddToCartButton productId={product.id} /&gt; {/* tiny Client Island */}
    &lt;/main&gt;
  );
}</code></pre>
<p>When you architect your next app, start with one simple rule: <strong>keep every component on the server by default, and opt into client JavaScript only where real interactivity lives.</strong> Your users'' batteries—and your Core Web Vitals—will thank you.</p>',
 '["architecture","performance","nextjs","edge"]',
 '[]',
 'google-oauth2|101848771434318992569',
 'published',
 '2026-10-14T09:00:00.000Z',
 '2026-10-14T09:00:00.000Z'),

('blog-05',
 'desktop-class-web-apps-webassembly',
 'Desktop-Class Web Apps (WebAssembly)',
 'How WebAssembly turns a regular browser tab into a near-native powerhouse for video editing, 3D modeling, and local AI inference.',
 '<p>For twenty years, there was an unspoken dividing line in software: lightweight forms and dashboards lived in the browser, while "serious" tools—video editors, CAD software, audio synthesizers, and local machine learning—required a 2 GB desktop installer. <strong>WebAssembly (Wasm)</strong> quietly erased that line.</p>

<figure>
  <img src="/images/blog/wasm-turbo-browser.jpg" alt="A modern web browser propped open like a sports car hood revealing a glowing precision turbocharger engine inside" />
  <figcaption>Popping the hood on WebAssembly: JavaScript still steers the UI, while a compiled Wasm engine handles the high-RPM math underneath.</figcaption>
</figure>

<h2>What WebAssembly Actually Is (Without the Jargon)</h2>
<p>Think of JavaScript as an extraordinarily flexible Swiss Army knife—fantastic for wiring buttons, fetching data, and orchestrating the DOM. But when you need to crunch 4K video frames at 60 FPS or run matrix multiplications for an AI model, dynamic typing and garbage collection pauses get in the way.</p>
<p><strong>WebAssembly</strong> is a compact, portable binary instruction format that runs inside the exact same secure browser sandbox as JavaScript, at near-native CPU speed. Instead of rewriting battle-tested engines in JavaScript, teams compile existing <strong>Rust, C, C++, or Go</strong> code directly into a <code>.wasm</code> module and call it right from a web page.</p>

<blockquote>WebAssembly doesn''t replace JavaScript—it gives JavaScript a turbocharger for the 5% of work that demands raw compute.</blockquote>

<h2>Real Desktop-Class Workloads Running in a Tab Today</h2>
<ul>
  <li><strong>3D Modeling &amp; Design (Figma, Blender-style CAD):</strong> C++ and Rust rendering engines compiled to Wasm + WebGL/WebGPU deliver buttery 60 FPS canvas manipulation with zero installation.</li>
  <li><strong>In-Browser Video &amp; Audio Editing:</strong> Tools like FFmpeg compiled to Wasm let users trim, transcode, and apply filters right on their own machine—no waiting 10 minutes to upload a 4 GB file to a server.</li>
  <li><strong>Local AI Inference:</strong> Running quantized LLMs, Whisper transcription, or background removal directly in the browser via Wasm + WebGPU means <strong>zero API latency and total privacy</strong>—user data never leaves the device.</li>
</ul>

<figure>
  <img src="/images/blog/wasm-creative-studio.jpg" alt="A single browser window powering a 3D wireframe sculpture, a video editing timeline, and a glowing local AI neural chip" />
  <figcaption>One URL, zero installers: 3D geometry, video timelines, and local AI inference running side-by-side inside a secure browser sandbox.</figcaption>
</figure>

<h3>How JavaScript &amp; Wasm Hand Off Work</h3>
<pre><code>// Load a compiled Rust/C++ Wasm module and call it like a normal JS function
const { instance } = await WebAssembly.instantiateStreaming(
  fetch(''/filters.wasm'')
);

// JavaScript handles the UI slider; Wasm crunches 8 million pixels in milliseconds
const { applyGaussianBlur } = instance.exports;
applyGaussianBlur(pixelBufferPtr, width, height, blurRadius);</code></pre>
<p>The biggest win isn''t just speed—it''s <strong>distribution</strong>. The moment a desktop-class tool runs in a browser tab, sharing a project becomes sending a link instead of asking someone to download an installer, update their OS, and pray their drivers match.</p>',
 '["webassembly","performance","architecture","ai"]',
 '[]',
 'google-oauth2|101848771434318992569',
 'published',
 '2026-11-02T10:30:00.000Z',
 '2026-11-02T10:30:00.000Z'),

('blog-06',
 'local-first-offline-capable-apps',
 'Local-First & Offline-Capable Apps',
 'Using IndexedDB, Service Workers, and sync engines so your web app feels instant on a mountain train—and syncs cleanly when signal returns.',
 '<p>Have you ever tapped a checkbox in a to-do app while walking into an elevator or riding a train through a tunnel—only to watch a spinning wheel freeze for eight seconds and then erase your click? That frustration happens because most web apps treat the remote server as the <em>only</em> source of truth, even for a 10-byte edit.</p>

<figure>
  <img src="/images/blog/local-first-train.jpg" alt="A traveler comfortably working on a laptop inside a train passing through a mountain tunnel with an offline icon outside while notes save instantaneously" />
  <figcaption>The train-tunnel test: a Local-First app stays calm and instantaneous even when the Wi-Fi drops to zero bars.</figcaption>
</figure>

<h2>The Core Shift: Read &amp; Write Locally First</h2>
<p>In a <strong>Local-First</strong> architecture, your app''s primary database lives right inside the user''s browser. Every click, keystroke, and drag-and-drop writes directly to local storage in under a millisecond—zero spinners, zero network lag. The cloud is still there, but it acts as a background sync partner rather than a gatekeeper blocking every interaction.</p>
<ul>
  <li><strong>IndexedDB (The Local Vault):</strong> A built-in, transactional browser database capable of storing hundreds of megabytes of structured records, drafts, and offline queues.</li>
  <li><strong>Service Workers (The Offline Concierge):</strong> A background script sitting between your app and the network that caches app shells, intercepts requests when offline, and replays queued mutations when connectivity returns.</li>
  <li><strong>Sync Engines &amp; CRDTs (The Peacekeepers):</strong> Libraries like ElectricSQL, Replicache, PowerSync, or Yjs merge concurrent edits from your laptop and phone automatically without "Whoops, your changes were overwritten" dialogs.</li>
</ul>

<blockquote>When an app reads and writes locally first, 0ms latency stops being a performance optimization—it becomes the default physics of your UI.</blockquote>

<figure>
  <img src="/images/blog/local-first-sync-bridge.jpg" alt="A glowing local storage vault on a laptop smoothly syncing and merging geometric data tiles across an illuminated bridge to a cloud server" />
  <figcaption>Once signal returns, the Service Worker and sync engine quietly stream local changes across the bridge and merge remote updates in the background.</figcaption>
</figure>

<h3>A Simple Mental Pattern: Optimistic Local Write + Sync Queue</h3>
<pre><code>// 1. Write immediately to local IndexedDB (UI updates in &lt; 1ms)
await localDb.tasks.put({ id, title, done: true, synced: false });

// 2. Queue a background sync when the browser is back online
if (''serviceWorker'' in navigator &amp;&amp; ''SyncManager'' in window) {
  const reg = await navigator.serviceWorker.ready;
  await reg.sync.register(''sync-tasks'');
}</code></pre>
<p>Even if your users rarely work on airplanes, building local-first makes your app feel noticeably snappier on flaky coffee-shop Wi-Fi and crowded subway commutes. Speed isn''t just about faster servers—sometimes it''s about not waiting on a server at all.</p>',
 '["local-first","offline","pwa","architecture"]',
 '[]',
 'google-oauth2|101848771434318992569',
 'published',
 '2026-11-21T14:15:00.000Z',
 '2026-11-21T14:15:00.000Z'),

('blog-07',
 'accessibility-a11y-by-default',
 'Accessibility (a11y) by Default',
 'Why building for screen readers, keyboard navigation, and crisp color contrast creates better products for everyone—and keeps teams compliant.',
 '<p>Walk down almost any city street and you''ll notice the sloped ramps cut into sidewalk corners. Those "curb cuts" were originally championed by wheelchair advocates—yet today they are used every single minute by parents pushing strollers, delivery workers wheeling crates, cyclists, and travelers dragging suitcases. In software, we call this the <strong>Curb-Cut Effect</strong>: when you design for accessibility from day one, the experience quietly becomes dramatically better for <em>every</em> user.</p>

<figure>
  <img src="/images/blog/a11y-curb-cut.jpg" alt="A sunny city sidewalk curb-cut ramp effortlessly shared by a wheelchair user, a parent with a stroller, a cyclist, and a traveler with rolling luggage" />
  <figcaption>The Curb-Cut Effect in action: accessibility features built for a few end up making everyday life smoother for everyone.</figcaption>
</figure>

<h2>Accessibility Is Both Craft and Compliance</h2>
<p>Treating accessibility (<strong>a11y</strong>) as a last-minute QA checklist is the most expensive way to build software. Retrofitting keyboard focus traps, screen-reader labels, and contrast ratios onto a finished app takes 5x longer than getting the HTML right the first time. Beyond great UX, strict standards like <strong>WCAG 2.2 AA</strong>, the ADA, and the European Accessibility Act (EAA) make accessibility an increasingly enforced legal baseline for modern web products.</p>

<h2>The 4 Habits That Cover 80% of Real-World a11y</h2>
<ul>
  <li><strong>Use native semantic HTML first:</strong> A real <code>&lt;button&gt;</code> gives you keyboard activation (Enter &amp; Space), focusability, and screen-reader role announcements for free. A clickable <code>&lt;div&gt;</code> gives you none of them.</li>
  <li><strong>Make keyboard navigation effortless:</strong> Unplug your mouse for five minutes and press <code>Tab</code> through your own app. Can you clearly see where focus is at every step? Can you open and close every modal with <code>Escape</code>?</li>
  <li><strong>Respect color contrast:</strong> Aim for at least a <strong>4.5:1 contrast ratio</strong> for body text (3:1 for large headings and UI controls). Low-contrast light-gray text doesn''t just hurt users with low vision—it becomes unreadable for anyone checking their phone in bright sunlight.</li>
  <li><strong>Label landmarks and controls clearly:</strong> Use <code>&lt;header&gt;</code>, <code>&lt;nav&gt;</code>, <code>&lt;main&gt;</code>, meaningful <code>alt</code> text on images, and explicit <code>&lt;label&gt;</code> elements on every input so screen readers can jump straight to what matters.</li>
</ul>

<figure>
  <img src="/images/blog/a11y-keyboard-contrast.jpg" alt="An inclusive web interface showing high-contrast cards, a glowing Tab key casting a bright focus ring on a button, and sound waves representing a screen reader" />
  <figcaption>Accessibility by default: crisp contrast, unmistakable keyboard focus rings, and clean semantic landmarks that screen readers can navigate effortlessly.</figcaption>
</figure>

<blockquote>If you have to add five ARIA attributes to make a <code>&lt;div&gt;</code> behave like a button, you didn''t need ARIA—you needed a <code>&lt;button&gt;</code>.</blockquote>

<h3>One Tiny Habit That Catches Regressions Early</h3>
<pre><code>// Pair semantic HTML with accessible React Testing Library queries:
// If your test can find it by role and accessible name, screen readers can too!
const submitBtn = screen.getByRole(''button'', { name: /save changes/i });
expect(submitBtn).toBeEnabled();</code></pre>
<p>When accessibility is built into your component primitives, design tokens, and tests by default, it stops feeling like extra work. It simply becomes how you ship clean, resilient, human-friendly software.</p>',
 '["accessibility","a11y","ui","ux"]',
 '[]',
 'google-oauth2|101848771434318992569',
 'published',
 '2026-12-11T11:00:00.000Z',
 '2026-12-11T11:00:00.000Z');

-- 3. Revamped About Me & "Now" profile (aligned with resume)
INSERT OR REPLACE INTO site_profile (id, name, headline, subheadline, bio, tracks, now_items, socials, open_to, updated_at) VALUES
('default',
 'Guhaprasaanth Nandagopal',
 'Senior UI & Full-Stack Engineer building fast, dependable product interfaces.',
 '9+ years crafting React, TypeScript, and Next.js frontends — alongside Node.js and Python backends — for high-trust fintech, energy, and healthcare teams.',
 'I specialize in turning complex, data-heavy workflows into clear, responsive interfaces that teams can ship and maintain with confidence. Across nine years at companies like JP Morgan Chase, Essent Guaranty, FreeWire Technologies, Wells Fargo, and Discover, I have led UI modernization, design-system adoption, micro-frontend migrations, and full-stack analytics dashboards. With formal UX design training (Meta & Google UX certificates) and AWS Developer certification, I enjoy sitting right at the intersection of product design, frontend architecture, and backend APIs.',
 '[{"title":"Product UI & Design Systems","summary":"Accessible, responsive React, TypeScript, and Next.js interfaces built on shared systems like MDS Web UI and Material-UI.","skills":["React","TypeScript","Next.js 15/16","MDS Web UI","Material-UI","Accessibility"]},{"title":"State, Testing & Scale","summary":"Predictable state with TanStack Query & Redux Toolkit, Webpack 5 Module Federation micro-frontends, and RTL/Cypress test suites.","skills":["TanStack Query","Redux Toolkit","Module Federation","React Testing Library","Cypress","Jest"]},{"title":"Full-Stack & Data Visualization","summary":"Interactive analytics with D3.js, Chart.js, and ECharts backed by Node.js, GraphQL, Python Flask/Django, and Cloudflare Workers.","skills":["Node.js","Python","GraphQL","D3.js / Chart.js / ECharts","AWS & Azure","Cloudflare Workers"]}]',
 '[{"category":"building","label":"Customer Teller Express (CTLX) at JP Morgan Chase","detail":"Building performant React, TypeScript, and MDS Web UI workflows with TanStack Query server-state optimization and React Testing Library coverage."},{"category":"exploring","label":"Edge-native portfolio & Workers AI","detail":"Evolving this Next.js 16 portfolio on Cloudflare Workers, D1, KV caching, and streaming AI endpoints."},{"category":"filming","label":"UI architecture & Python walkthroughs (@guhandelta)","detail":"Sharing practical deep dives on React architecture, state management tradeoffs, and Python backends on YouTube.","url":"https://www.youtube.com/@guhandelta"}]',
 '[{"label":"LinkedIn","url":"https://www.linkedin.com/in/guhaprasaanthnandagopal/","handle":"guhaprasaanthnandagopal"},{"label":"GitHub","url":"https://github.com/guhandelta","handle":"guhandelta"},{"label":"Medium","url":"https://medium.com/@guhaprasaanth","handle":"@guhaprasaanth"},{"label":"DZone","url":"https://dzone.com/users/5292216/guhaprasaanth.html","handle":"guhaprasaanth"},{"label":"YouTube","url":"https://www.youtube.com/@guhandelta","handle":"@guhandelta"}]',
 'Open to Senior/Staff UI Engineering, Frontend Architecture, and Full-Stack (TypeScript + Python) roles, advisory, and collaborations (Charlotte, NC · US Eastern Time).',
 '2026-12-11T00:00:00.000Z');

-- 4. Interactive UI & Python Playground Demos (replaces the dated 2020 next/Image gallery)
INSERT OR REPLACE INTO playground_demos (id, slug, title, category, summary, tech_stack, demo_url, code_url, video_id, preview_media_url, featured, sort_order, created_at, updated_at) VALUES
('demo-01', 'streaming-ai-interface', 'Streaming AI Response UI', 'ui',
 'Interactive token-streaming layout with smooth auto-scroll, inline citation chips, and zero layout shift.',
 '["React","Next.js","TypeScript","SSE"]', NULL, 'https://github.com/guhandelta', NULL, NULL, 1, 1,
 '2026-12-08T00:00:00.000Z', '2026-12-08T00:00:00.000Z'),

('demo-02', 'fastapi-react-realtime-dashboard', 'FastAPI + React Live Metrics', 'fullstack',
 'Real-time Python FastAPI backend streaming structured telemetry into an animated React component grid.',
 '["Python","FastAPI","React","TypeScript"]', NULL, 'https://github.com/guhandelta', NULL, NULL, 1, 2,
 '2026-12-08T00:00:00.000Z', '2026-12-08T00:00:00.000Z'),

('demo-03', 'interactive-d3-command-menu', 'Animated Command & Radial Menu', 'animation',
 'Keyboard-first command palette and fluid D3/CSS spring transitions built for accessibility and speed.',
 '["TypeScript","D3.js","CSS","ARIA"]', NULL, 'https://github.com/guhandelta', NULL, NULL, 1, 3,
 '2026-12-08T00:00:00.000Z', '2026-12-08T00:00:00.000Z');
