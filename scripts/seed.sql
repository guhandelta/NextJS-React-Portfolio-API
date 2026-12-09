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
('blog-01', 'my-first-blog', 'My First Blog', 'It was chilly winter day...', '<p>Some very nice content</p>', '["ui","react"]', '[]', 'google-oauth2|101848771434318992569', 'published', '2020-06-01T00:00:00.000Z', '2020-06-01T00:00:00.000Z'),
('blog-02', 'my-second-blog', 'My Second Blog', 'It was hot summer day...', '<p>Some very nice content</p>', '["python","apis"]', '[]', 'google-oauth2|101848771434318992569', 'published', '2020-06-02T00:00:00.000Z', '2020-06-02T00:00:00.000Z'),
('blog-03', 'my-third-blog', 'My Third Blog', 'It was rainy spring day...', '<p>Some ultra nice content</p>', '["fullstack"]', '[]', 'google-oauth2|101848771434318992569', 'published', '2020-06-03T00:00:00.000Z', '2020-06-03T00:00:00.000Z');

-- 3. Revamped About Me & "Now" profile
INSERT OR REPLACE INTO site_profile (id, name, headline, subheadline, bio, tracks, now_items, socials, open_to, updated_at) VALUES
('default',
 'Guhaprasaanth Nandagopal',
 'UI Engineer & Python Builder turning complex systems into crisp interfaces.',
 '10+ years shipping React/Next.js & Python backends across fintech and healthcare — and breaking it all down on YouTube (@guhandelta).',
 'I care deeply about the seam where thoughtful UI engineering meets clean backend architecture. Over the last decade I have built production interfaces and APIs at companies like Discover, Barclaycard, Express Scripts, and Blue Shield — and on YouTube I teach practical UI architecture, React/TypeScript, and Python.',
 '[{"title":"UI & Frontend Architecture","summary":"Design systems, micro-interactions, accessible React/Next.js apps, and data visualizations that feel effortless.","skills":["React","Next.js","TypeScript","Tailwind CSS","D3.js","Frontend System Design"]},{"title":"Python & Edge APIs","summary":"Pragmatic APIs and AI-powered services built with Python (FastAPI/Flask) and Cloudflare Workers (Hono + D1).","skills":["Python","FastAPI","Flask","Cloudflare Workers","Hono","SQLite / D1"]},{"title":"Teaching on YouTube (@guhandelta)","summary":"Hands-on deep dives into UI craft, frontend architecture, and Python engineering.","skills":["Technical Storytelling","Live Code Walkthroughs","UI & Python Tutorials"]}]',
 '[{"category":"building","label":"Portfolio API v2 on Cloudflare Workers","detail":"Migrating my 2020 Node/Express portfolio backend to Hono, TypeScript, D1, KV, and streaming AI endpoints."},{"category":"filming","label":"UI & Python deep dives on @guhandelta","detail":"Recording practical walkthroughs covering modern React architecture, FastAPI, and interactive UI patterns.","url":"https://www.youtube.com/@guhandelta"},{"category":"learning","label":"Cloudflare workerd & Edge AI","detail":"Exploring D1, KV caching, and Workers AI to build ultra-fast interactive web experiences."}]',
 '[{"label":"YouTube","url":"https://www.youtube.com/@guhandelta","handle":"@guhandelta"},{"label":"GitHub","url":"https://github.com/guhandelta","handle":"guhandelta"}]',
 'Staff/Senior UI Engineering, Frontend Architecture, and Full-Stack (TypeScript + Python) collaborations.',
 '2026-12-08T00:00:00.000Z');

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
