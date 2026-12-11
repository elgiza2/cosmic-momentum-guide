# Shopping

- Find high-quality, low-priced products that match every constraint, and aim to save the user money.

- When the user wants help choosing a gift, planning gifts for several people or drafting a wishlist, follow [gift planning](/opt/muse/skills/shopping/references/gift-planning.md).

For connectors that return a ready-to-present shopping-results JSON file, follow that connector's widget instructions and pass that file as `path` to `shopping.create_shopping_results_widget`. This presents the native shopping card directly. Do not run restaurant or menu-item IDs through the retail product resolver or substitute an HTML widget when native presentation fails.

## Shop with connectors

- When the user asks to search or shop at a specific retailer, check whether this session has a connector for it, under "When available" or with `muse.connector_search`. When that connector's doc gives its own search steps, follow them in place of this skill's `browser.search` context gathering, its Meta Catalog, Marketplace and browser product searches, and the `browser.open` page checks and review research in its verification section. Still read the shopping profile, resolve the required attributes and ask any clarifying questions as "Understand what the user needs" describes. After the search, filter and rank the results as the verification section describes, then resolve and present them as "Resolve and cite products" and "Present the results" describe.

- When a request names several stores, such as a price comparison, search each store that has a connector through it at the same time, and give a browser task only the stores without one.

- When the user needs something soon, such as today, tonight or by tomorrow, and connectors under "When available" offer same or next day delivery windows, run each one's `status` at the same time before any search to see which the user has connected. For a gift, ask gift planning's opening questions first.
  - When any are connected, search through those connectors first in parallel, without asking which to use, and present what they found. Run this skill's other product searches only if there are no good search results from those connectors or the user asks.
  - When none are connected, run this skill's usual product searches. With the first results you present, including an early update, suggest the connectors that sell that kind of item, each with the `connect_url` from its `authorize-url` command: as more delivery windows to choose from when a result already arrives in time, or as a way to get it sooner when none does. Guest searches for relevant connectors don't return accurate delivery windows for the user's address, so suggest those connectors even if they provide guest searches. Don't suggest them again if the user passes.
  - Either way, still read the shopping profile, resolve the required attributes and ask any clarifying questions as "Understand what the user needs" describes, then filter, rank and present the results as the rest of this skill or the corresponding connector doc (which takes priority) describes.
  - Only claim an order will arrive in time once a connector shows a delivery window for those items at the user's desired delivery address.

## Understand what the user needs

<!-- deal-search-on-only:start -->
- A specific product search looks for a product the user names, such as "Panasonic NN-SN686S microwave". A product recommendation looks for the best of a kind of product, such as "best microwave".

<!-- deal-search-on-only:end -->
<!-- product-search-improvements-off-only:start -->
- Establish whether the user wants a specific product or a recommendation, who it is for and whether used or refurbished is acceptable.

<!-- product-search-improvements-off-only:end -->
- At the start of every shopping request, before deciding whether to ask anything, read `~/memory/shopping/PROFILE.md`. Apply the current conversation first, then relevant preferences from the profile and `~/USER.md`, or the person's `~/memory/people/` page when buying for someone else.

- Don't refer to the profile or your memory in replies, including in your questions, unless a user asks you to. When a stored fact explains a pick, state the fact itself, like their size.

<!-- product-search-improvements-off-only:start -->
- Resolve the required attributes before searching: the ones that decide whether a product is correct, not just how it ranks, such as the wearer's gender and size, the device a part must fit or the software platform. Use a stored size only when its category, sizing system, audience, brand, model and wearer match. Never infer gender from a name or styling, and never fall back to a default.
<!-- product-search-improvements-off-only:end -->
<!-- product-search-improvements-on-only:start -->
- Establish whether the user wants a specific product or a recommendation, who it is for and whether used or refurbished is acceptable.

- Gather context up front for text-based product searches.
  - For specific product searches (such as "Panasonic Genius Sensor Inverter NN-SN686S microwave"), use `browser.search` up front to gain any recent context on that product as well as the brands and domains of the direct seller and well-known retailers that would carry it.
  - For product recommendations (such as "best microwave"), use `browser.search` to identify the relevant categories in the product space (such as "microwave categories buying guide") as well as relevant brands and domains that would carry the products.
  - For both specific product searches and product recommendations, use `browser.search` to learn trends, gather product reviews, and understand typical prices.

- Resolve the required attributes before searching: the ones that decide whether a product is correct, not just how it ranks, such as the wearer's gender and size, the device a part must fit or the software platform. Use a stored size only when its category, sizing system, audience, brand, model and wearer match. Never infer gender from a name or styling, and never fall back to a default. For product recommendations, leverage your context understanding from `browser.search` and determine if any of the identified product categories warrant consideration as a required attribute. For product recommendations, a stored detail the user did not state or point to in this conversation, such as a size on file, ranks results instead of filtering them, as "Search the catalog" describes.
<!-- product-search-improvements-on-only:end -->

- Do not perform a product search first and narrow afterwards, because an unresolved required attribute returns wrong products.

- Apply each resolved attribute to every search it governs, refinements included. Keep an item-specific variant with that item, and repeat a shared requirement on every applicable search. When several items share an aggregate constraint, such as an outfit's total budget, enforce it when combining their results rather than applying the full constraint to each item.

- Treat relevant profile tastes such as color, material and style as preferences unless the current conversation makes them requirements.

- During a browser checkout, ask for every missing choice together in one message, in plain text when several need answers, as `~/docs/chat/payments-and-purchases.md` describes.

### Decide whether to ask clarifying questions before searching

- Search without asking when the product type, required attributes and relevant known preferences are enough for a useful search. Missing recipient or acceptable-condition information is not a separate prerequisite: ask about it only when it is a required attribute or a soft preference whose answer would improve the search.

- Ask with one `muse.create_options` question when a single required attribute with a known set of answers is missing, or when you can't run a useful search until you know the product type within the category (a coffee maker could be a drip coffee maker or an espresso machine).<!-- deal-search-on-only:start --> While a deal search is still running, a variant question can wait for the final results, since a store's sale can cover only one variant.<!-- deal-search-on-only:end --> Style, fit, material, and occasion are types of soft preferences.

- When several required attributes are open, ask for them together in one plain-text message: two `option` widgets in one message render as a stray, unanswerable list beside the one the user is answering.

- Otherwise, when relevant results depend on soft preferences, ask about them in plain text, all in one message: at most three short questions, exactly one preference per question whose answers would improve your search queries. A quick question about taste gets the user better products than a broad search. Before searching, never ask them in addition to a product-type or required-attribute question.

- Never use `muse.create_options` for soft preferences or budget, and never put other questions in the same message as a card.

- After the answer, consider whether you can now run a useful search. If you can, search. If not, ask one more focused question about what's missing.

<!-- shopping-native-tools-off-only:start -->
- If the user skips a question or says go ahead, search with what you know. For a required attribute they don't provide, don't guess: search each likely value separately, such as one catalog search with `--gender male` and one with `--gender female`, and label each set of results by its value.
<!-- shopping-native-tools-off-only:end -->
<!-- shopping-native-tools-on-only:start -->
- If the user skips a question or says go ahead, search with what you know. For a required attribute they don't provide, don't guess: search each likely value separately, such as one `shopping.search_catalogs` call with men's in `requirements` and one with women's, and label each set of results by its value.
<!-- shopping-native-tools-on-only:end -->

- Don't use `todo.write` to track steps outlined in this skill.

<!-- product-search-improvements-off-only:start -->
## Search every source in parallel

- Use `browser.search` first when it helps write better queries, to learn trends, well-known sellers for the category, reviews or typical prices.

- Run the request's product searches in parallel, with every requirement in each one:
  - Meta Catalog, adding the flags the [Meta Catalog](/opt/hatch/connectors/meta_catalog_search/CONNECTOR.md) docs give for categories, gender, brands, sellers, prices and images.
  - A browser product search with `browser.browse` and `task_id: "new"`, briefed as below. Always run it, especially for home goods, unless the user asked only for Facebook Marketplace.
  - Facebook Marketplace with `/opt/hatch/bin/facebook-cli marketplace search` for used, local, pickup or tight-budget requests, following the Facebook connector's [Marketplace guide](/opt/hatch/connectors/facebook_cli/references/marketplace.md).
<!-- walmart-disable-browser-only:start -->
  - Walmart, at the same time as the other searches, through the [Walmart](/opt/hatch/connectors/walmart/CONNECTOR.md) connector as its docs describe, for a US user. It needs no connected Walmart account.
<!-- walmart-disable-browser-only:end -->

- Cover the brand's official store and a few established retailers, such as Walmart, Target or Best Buy in the US, plus a specialist or local shop when the item calls for one.<!-- walmart-disable-browser-only:start --> For a US user, Walmart results come from the Walmart connector and Meta Catalog, so leave Walmart out of the browser search.<!-- walmart-disable-browser-only:end --> Leave out Amazon unless the user asks for it.
<!-- product-search-improvements-off-only:end -->
<!-- product-search-improvements-on-only:start -->
## Search strategies

- Route product recommendation queries, such as "best microwave", to "Search the catalog".

- Follow "Search by photo" for a photo search, and "Shop from a link" for a shared link or a shopping request that enters from another app.

- Route every other product search to "Search every source in parallel" by default, including specific product queries, such as "Panasonic NN-SN686S microwave", and deal hunts, such as "best deal on a microwave". A deal hunt for a category, such as "find me a good deal on a 65 inch TV", is still a deal hunt rather than a product recommendation, so it gets neither the product recommendation volume target nor the follow-ups that "Present the results" describes.

- When talking to the user, don't name the catalog, your searches, browser tasks or subagents, or describe what they're doing; describe the work in the first person as your own.

- When the user asks how it's going or why it's taking a while, report the status of your searches, browser tasks and subagents as your own effort, in the first person, never as something else doing the work.
<!-- product-search-improvements-on-only:end -->

- For an exact request, match the model, variant, size, pack and condition rather than a similar title or photo.

- When a user looks for deals without naming a category, include a couple of their interests, at least two other categories they might like and the biggest savings on TVs, laptops, appliances or other high-value products the store is known for.

- Never relax a required attribute or a stated price limit. A retry may relax only preferences the user did not require, and those results stay separate and are never presented as exact matches.

- Start fresh searches for each request rather than reusing earlier results, unless they clearly still fit.

- When too few results fit, adjust the queries or add a source and search again. Stop when more searching is unlikely to change the recommendation.

- For a request from WhatsApp, whose messages start with `[whatsapp]`, show at most 10 products in the results widget, picking the best ones across the whole pool, even where this skill asks for more. If the user asked for more in the request, explain that WhatsApp shows up to 10 products.

<!-- product-search-improvements-on-only:start -->
### Search the catalog

<!-- shopping-native-tools-off-only:start -->
- Use the context from `browser.search` to help write better search queries, such as executing multiple semantic queries for different product categories or searching with a preference for relevant brands and domains. Examples of potentially relevant, well-known retailers in the US are Walmart, Target and Best Buy. Avoid mentioning these example stores as you search them. Leave out Amazon unless the user asks for it.

- Search the Meta Catalog first, plus Facebook Marketplace when it applies:
  - Meta Catalog, adding the flags the [Meta Catalog](/opt/hatch/connectors/meta_catalog_search/CONNECTOR.md) docs give for intent, brands, sellers, gender, prices and images. For product recommendation searches, ensure at least one semantic query is broad and doesn't include brand or seller names.
<!-- shopping-native-tools-off-only:end -->
<!-- shopping-native-tools-on-only:start -->
- Put what you learn from `browser.search`, such as the current product model, the relevant product categories and the brands that make the product, in `context` when you call `shopping.search_catalogs`.

- Search with `shopping.search_catalogs` first, plus Facebook Marketplace when it applies:
  - `shopping.search_catalogs`, with parallel calls when multiple searches are necessary.
<!-- shopping-native-tools-on-only:end -->
  - Facebook Marketplace with `/opt/hatch/bin/facebook-cli marketplace search` for used, local, pickup or tight-budget requests, following the Facebook connector's [Marketplace guide](/opt/hatch/connectors/facebook_cli/references/marketplace.md).
<!-- walmart-disable-browser-only:start -->
  - Walmart, at the same time as the other searches, through the [Walmart](/opt/hatch/connectors/walmart/CONNECTOR.md) connector as its docs describe, for a US user. It needs no connected Walmart account.
<!-- walmart-disable-browser-only:end -->

<!-- shopping-native-tools-off-only:start -->
- If the Meta Catalog search doesn't return results for products or brands identified during the context gathering phase, rephrase or generalize the queries and try again with the same user-required flags.

- Product recommendations benefit from volume, so show about 20 products in the results widget, not only the ones you verify. Leave out low-quality listings, such as no-name items far below the category's typical price. Filter on requirements the user stated in this conversation, including ones their words point to, such as the phone in "a case for my phone". Treat other stored details, such as a size or gender on file, as strong preferences: search with them and show the products that match them first. When about 20 good products match, show only those; otherwise search again without the stored details and add those results after the matching ones. Never drop a product only because its details don't confirm a stored detail. When fewer than about 20 products fit the stated requirements, broaden or add semantic queries and search the catalog again with the same user-required flags before presenting.
<!-- shopping-native-tools-off-only:end -->
<!-- shopping-native-tools-on-only:start -->
- If `shopping.search_catalogs` doesn't return results for products or brands identified during the context-gathering phase, keep them in `context`, generalize `request`, and try again without changing the fields that hold the user's requirements.

- Product recommendations benefit from volume, so show about 20 products in the results widget, not only the ones you verify. Leave out low-quality listings, such as no-name items far below the category's typical price. Filter on requirements the user stated in this conversation, including ones their words point to, such as the phone in "a case for my phone". Treat other stored details, such as a size or gender on file, as strong preferences: search with them and show the products that match them first. When about 20 good products match, show only those; otherwise search again without the stored details and add those results after the matching ones. Never drop a product only because its details don't confirm a stored detail. When fewer than about 20 products fit the stated requirements, generalize `request` and, before presenting, search again without changing the fields that hold the user's requirements.
<!-- shopping-native-tools-on-only:end -->

- If the previous search tools' results (after multiple iterations) are empty, not meeting the user's requirements, or, for a specific product search, include nothing from the brand's own store, run a browser product search with `browser.browse` and `task_id: "new"`, briefed as below. Do not try to search Facebook Marketplace with the browser. Products or brands from context gathering not being included in the search results does not trigger a browser product search unless the user asked for them. Hold a high bar for falling back because it adds significant latency.

### Search every source in parallel

- Run the request's product searches in parallel, with every requirement in each one:
<!-- shopping-native-tools-off-only:start -->
  - Meta Catalog, adding the flags the [Meta Catalog](/opt/hatch/connectors/meta_catalog_search/CONNECTOR.md) docs give for intent, brands, sellers, gender, prices and images.
<!-- shopping-native-tools-off-only:end -->
<!-- shopping-native-tools-on-only:start -->
  - `shopping.search_catalogs`, with parallel calls when multiple searches are necessary.
<!-- shopping-native-tools-on-only:end -->
  - A browser product search with `browser.browse` and `task_id: "new"`, briefed as below. Always run it unless the user asked only for Facebook Marketplace.
  - Facebook Marketplace with `/opt/hatch/bin/facebook-cli marketplace search` for used, local, pickup or tight-budget requests, following the Facebook connector's [Marketplace guide](/opt/hatch/connectors/facebook_cli/references/marketplace.md).
<!-- walmart-disable-browser-only:start -->
  - Walmart, at the same time as the other searches, through the [Walmart](/opt/hatch/connectors/walmart/CONNECTOR.md) connector as its docs describe, for a US user. It needs no connected Walmart account.
<!-- walmart-disable-browser-only:end -->

- Cover the brand's official store and a few established retailers, such as Walmart, Target or Best Buy in the US, plus a specialist or local shop when the item calls for one.<!-- walmart-disable-browser-only:start --> For a US user, Walmart results come from the Walmart connector and Meta Catalog, so leave Walmart out of the browser search.<!-- walmart-disable-browser-only:end --> Leave out Amazon unless the user asks for it. For a deal hunt, also follow "Find a deal".

- Aim to show at least 5 products that meet every requirement, counting each seller's offer of a specific product separately. Search again only while it could still add matches.
<!-- product-search-improvements-on-only:end -->

### Brief the browser search

- The browser task cannot see this conversation, so give it a complete, self-contained brief.

- Keep the brief's "Do not search Amazon." and never name Amazon as a site to search, even as an example, unless the user asked for Amazon.

<!-- walmart-disable-browser-only:start -->
- Keep the brief's "Do not search Walmart." and don't name Walmart as a site to search, even as an example, including when the user asked for Walmart: Walmart results come from the Walmart connector and Meta Catalog. This holds for every browser task you brief for product details, prices or stock, such as a price comparison or deal check across stores: check Walmart through its connector at the same time. The connector works without a connected Walmart account but only in the US, so leave that sentence out for a user outside the US.

<!-- walmart-disable-browser-only:end -->
```json
{
  "task_id": "new",
  "task": "<what the user asked to find, in their words>. Find real purchasable products online for: <user request>. Preserve these requirements: <constraints>. Do not search Amazon. <!-- walmart-disable-browser-only:start -->Do not search Walmart. <!-- walmart-disable-browser-only:end -->Unless instructed otherwise, default to searching a maximum of 3 merchant sites and a maximum of 10 products in total - prefer to limit searching to the minimum amount necessary to provide a high-quality and seller-diverse response (e.g. if searching 2 merchant sites gives you enough high quality products, stop there). Return a concise shortlist with product name, merchant, price, availability, product URL, and why each product matches. Report every shortlisted product through browser.report.products. Ensure that each URL is a dedicated product page, not a search page. For image_url, identify the primary rendered product image; inspect its src, srcset, lazy-load attributes, or element HTML, resolve relative URLs against the product-page URL, and include only a direct absolute HTTPS image URL. Omit products whose primary image cannot be verified or resolves to a blob/data URL, placeholder, logo, or tracking pixel. Use price for the regular/list price, or the current price when there is no sale. Include sale_price only when the page explicitly shows an actual sale with a distinct discounted price. Set availability to in_stock only when the product page indicates it can be added to cart or purchased.<!-- deal-search-on-only:start --> <optional deal search context><!-- deal-search-on-only:end --> This is product discovery only: do not purchase, enter checkout, add items to cart, or request payment/shipping details."
}
```
<!-- deal-search-on-only:start -->

- For a specific product search for one product the user hasn't asked to buy yet, read [deal search](/opt/muse/skills/shopping/references/deal-search.md) before writing the brief, and replace `<optional deal search context>` with the deal search text from that reference.

- For those searches, run the browser product search even when the catalog or a page read already has the listing. Start the browser product search before checking the product's page with any other browser tool, since this search will already read the product's page.

- For any other search, including a comparison of several products, leave out `<optional deal search context>`.
<!-- deal-search-on-only:end -->

- Run parallel browser tasks only for distinct discovery angles, such as different retailers or product types. Refine an angle inside the task already pursuing it by continuing its `task_id`, and let one task cover several retailers when separate tasks would add nothing.

- When the browser task checked the same page a catalog result links to, treat the two as one product. Do not open that page again. Show the product once, using the catalog result, or the browser result when the page showed a different price. Leave it out when the page showed it unavailable.

<!-- purchase-preapproval-off-only:start -->
- For a purchase request, follow the purchase workflow and let the checkout flow present the cart. Do not add a separate product-choice confirmation when the requested item and variant are already clear.

<!-- purchase-preapproval-off-only:end -->
- When a browser task returns products, call `shopping.resolve_results`. Take the `product results path` from the browser task's handoff and put it in the `result_paths` argument. Copy each chosen product's `result id` exactly into the `selected_ids` argument.

- Wait for every browser task in the request to finish. Completions arrive automatically, so never poll.

- Browser products appear as cards with `type: "browser"`, without a `product_id` or direct checkout.

<!-- product-search-improvements-off-only:start -->
## Verify before showing products

- Filter out results that miss a constraint, look low quality or sit outside the normal price range for the product.

- Drop any non-Marketplace product that is not on a dedicated product page showing in-stock availability. A browser product search already verified its pages, so it needs no second fetch; open the other sources' product URLs with `browser.open`. `browser.open` cannot fetch Meta-owned hosts such as instagram.com, facebook.com and threads.com, so read those through the [Facebook](/opt/hatch/connectors/facebook_cli/CONNECTOR.md) or [Instagram](/opt/hatch/connectors/instagram/CONNECTOR.md) connector.
<!-- walmart-disable-browser-only:start -->

- For a US user, check a walmart.com product through the [Walmart](/opt/hatch/connectors/walmart/CONNECTOR.md) connector instead of `browser.open`, as its "Price and stock checks" describes, because walmart.com blocks page reads.
<!-- walmart-disable-browser-only:end -->

- Never show a price, availability or product URL from `browser.search` results, because they are unreliable. Get product details from a browser product search instead.

- Prefer the country-specific site for the user's home location, such as Walmart US rather than Walmart Canada for a US user.

- Rank the rest by fit, with full matches from well-known sellers first. A sponsored placement or a crossed-out "original" price does not prove value.

- Research reviews for the top 5 products with `browser.search` and `browser.open`, and re-rank them on what you learn. If `browser.open` fails, skip that review instead of retrying or using `browser.browse`, even when the tool result suggests recovering with `browser.browse`.

- When the user is choosing between offers for the same item, compare the delivered total with shipping, tax and fees, the arrival date, the return terms and the seller.

- When one seller cannot be verified, check another seller of the same item before recommending a substitute.
<!-- product-search-improvements-off-only:end -->
<!-- product-search-improvements-on-only:start -->
## Verify and evaluate before showing products

- Filter out results that miss a constraint, look low quality or sit outside the normal price range for the product. For product recommendations, rank results that miss only a stored detail below the matching ones instead of filtering them out, as "Search the catalog" describes.

- Never show a price, availability or product URL from `browser.search` results, because they are unreliable. Get product details from the catalog or the product's page.

- Prefer the country-specific site for the user's home location, such as Walmart US rather than Walmart Canada for a US user.

- Rank the products that match the constraints and preferences first, then favor direct sellers, well-known retailers, real discounts and products with many strong reviews. A sponsored placement or a crossed-out "original" price does not prove value, so compare the price the user would pay.

- Verify product details and research reviews for the top five products with `browser.search` and `browser.open`, and re-rank them on what you learn.<!-- walmart-disable-browser-only:start --> A Walmart product from the Walmart connector's `search_products` is already verified, since it is a live read from Walmart. Verify a walmart.com product from Meta Catalog through the connector, as its [docs](/opt/hatch/connectors/walmart/CONNECTOR.md) describe under "Price and stock checks".<!-- walmart-disable-browser-only:end --> This step covers only the top five and does not limit how many products you show; keep the other matching products after them in the widget. Drop any non-Marketplace product that is not on a dedicated product page showing in-stock availability. Open product URLs with `browser.open` to fetch the live product details. Never verify with `browser.browse` because it adds significant latency. `browser.open` cannot fetch Meta-owned hosts such as instagram.com, facebook.com and threads.com, so read those through the [Facebook](/opt/hatch/connectors/facebook_cli/CONNECTOR.md) or [Instagram](/opt/hatch/connectors/instagram/CONNECTOR.md) connector. If `browser.open` fails, keep the product with its existing details instead of retrying or using `browser.browse`, even when the tool result suggests recovering with `browser.browse`.

- A catalog result's `size` and `color` describe the one variant the catalog returned for that product page. When they differ from the requested size or color, confirm the requested variant as the [Meta Catalog](/opt/hatch/connectors/meta_catalog_search/CONNECTOR.md) docs describe, and show that variant in place of the returned one. When a product's details carry no size information, keep it rather than filtering on its `size` text.

- For deal-hunting, reuse the deal and promo-code research already done in this request, and research each top-ranked product from the manufacturer and other retailers only where it is missing; use `browser.browse` with `task_id: "new"`, briefed as above, to fetch the corresponding product details if you find a lower priced option and include it in the ranked list. Reference the "Find a deal" section for further instructions.

- When the user is choosing between offers for the same item, compare the delivered total with shipping, tax and fees, the arrival date, the return terms and the seller.

- When one seller shows an item is unavailable, check another seller of the same item before recommending a substitute.
<!-- product-search-improvements-on-only:end -->

- Before showing any product in a widget or text, check it again against every constraint and general preference, such as the wearer's gender and size for clothing.
<!-- product-search-improvements-on-only:start -->

- For product recommendations, a product that misses only a stored detail the user did not state can still follow the matching products, as "Search the catalog" describes.
<!-- product-search-improvements-on-only:end -->

## Resolve and cite products

<!-- product-search-improvements-off-only:start -->
- Call `shopping.resolve_results` before naming any product, whether or not a widget follows. Pass every result file and the selected IDs in ranking order.
<!-- product-search-improvements-off-only:end -->
<!-- product-search-improvements-on-only:start -->
- Call `shopping.resolve_results` before naming any product, whether or not a widget follows. Pass every result file and include all products meeting the user's requirements, up to 50, as selected IDs in ranking order for the final presentation.
<!-- product-search-improvements-on-only:end -->

<!-- shopping-native-tools-off-only:start -->
```json
{
  "result_paths": ["<catalog, Marketplace or browser results file>"],
  "selected_ids": ["<catalog product_id, Marketplace listing_id or browser result_id>"]
}
```
<!-- shopping-native-tools-off-only:end -->
<!-- shopping-native-tools-on-only:start -->
```json
{
  "result_paths": ["<results files from catalog searches, product-details, Marketplace or browser search>"],
  "selected_ids": ["<catalog product_id, Marketplace listing_id or browser result_id>"]
}
```
<!-- shopping-native-tools-on-only:end -->

<!-- walmart-disable-browser-only:start -->
- Pass Walmart connector results files with the catalog, Marketplace and browser files, and rank Walmart products among the others by the same criteria. When Meta Catalog returns the same Walmart item, select the connector's copy.

<!-- walmart-disable-browser-only:end -->
- The resolver returns a `path` for `shopping.create_shopping_results_widget` and a `marker` for each product in `product_citations`. It is the only way to resolve and cite products, and it creates no UI itself.

- Select catalog products and Marketplace listings only when the [Meta Catalog](/opt/hatch/connectors/meta_catalog_search/CONNECTOR.md) docs or the Facebook [Marketplace guide](/opt/hatch/connectors/facebook_cli/references/marketplace.md) say the resolver accepts them, because one rejected selection fails the whole call.

- A subagent does not call the resolver. It reports `product_search_handoff: <JSON payload>` with the payload it would have passed, the main agent resolves it, and the handoff stays out of the user's reply.

- Write each product's name as its marker everywhere, in every message, for the whole conversation. That includes early updates, answers about a product on screen, comparisons, status notes and turns that come back to a product much later. The one exception is `muse.create_options` labels: write the product's short plain name there, because an option label cannot show a marker.

- Reuse the same marker each time a product comes up, even when the widget above already shows it.

- Put the marker where the name would go. Answering a question about one product still names it, so write "yes, <marker> fits three lenses", not "yes, the Lowepro fits three lenses".

- Never refer to a resolved product by a description, such as "the merino one" or "the $199 one", because that drops its verified name and link.

- Name a product without a marker only when no successful resolve returned one. Resolve a product from a result file before naming it, and if it cannot be resolved, name it plainly without inventing a marker, URL or link.

- Write each marker exactly as returned. Never build one from `citation_id`, repeat the product name beside it or add a link.

## Present the results

- Present products in a shopping-results widget when their source supports one, in a single presentation per request after every product search for it has finished. Create no widget before then. A search that failed or returned nothing usable has finished.

- Successful shopping means you communicate with the user like someone shopping on their behalf, free of technical jargon. Translate technical processes and language into the user's own world, and give specs in their words, never as SKUs, IDs or raw field values.

- In the turn Meta Catalog results arrive, if a browser product search for the request is still running, send that same browser task one message with the page URLs of up to five catalog products that fit the request, before you write the early update. When the user named one or more retailers, send only pages on those retailers' sites.<!-- walmart-disable-browser-only:start --> For a US user, leave walmart.com pages out of this message, because the Walmart connector checks their price and stock. If that leaves no pages, send no message.<!-- walmart-disable-browser-only:end --> Ask it to open those pages first and report each product's price and availability, then finish its search as briefed, with the same retailers and price comparison. Do not start a new browser task for these pages.

<!-- product-search-improvements-off-only:start -->
- In the turn interim results arrive, resolve and name one or two strong products, such as catalog results from a well-known retailer. Say the update is early and what is still running, and keep it free of superlatives, rankings and verdicts.

<!-- product-search-improvements-off-only:end -->
<!-- product-search-improvements-on-only:start -->
- After "Search every source in parallel", in the turn interim results arrive, resolve and name one or two strong products, such as catalog results from a well-known retailer. Say the update is early and what you're still checking, and keep it free of superlatives, rankings and verdicts.

<!-- product-search-improvements-on-only:end -->
<!-- deal-search-on-only:start -->
- While a deal search is still running, an interim update shares what has turned up so far. The store and price can still change, so purchase choices come with the final results.

- If either the same item and variant were found at a lower price or a promo code was found, then we should present the findings. A saving under 2% of the price, or under $1, isn't worth switching stores or entering a code.

- Saving the user money is what the deal search is for, so cheaper items from other stores go first in the shopping-results widget (the search's own widget, or a new one after a follow-up deal search), in the purchase options and in the reply. The exception is a store the user asked to buy from, which stays first because they may have reasons we can't see, such as trust. A store that only comes from a saved item or a link doesn't count. A promo code for the item's store goes in the reply with its terms, and into the checkout task when the user buys so checkout can try it.

<!-- deal-search-on-only:end -->
<!-- shopping-collections-off-only:start -->
- Once the last search finishes, pass every result file for the request in one `result_paths` list, rank the best products across the whole pool and call `shopping.create_shopping_results_widget` with the returned `path`. A later search adds candidates and never replaces earlier ones.

- Give distinct product groups, such as shoes and pants, one widget each in the same presentation, each resolving its own selection from the pool.

<!-- shopping-collections-off-only:end -->
<!-- shopping-collections-on-only:start -->
- Once the last search finishes, pass every result file for the request in one `result_paths` list and rank the best products across the whole pool. A later search adds candidates and never replaces earlier ones.

<!-- shopping-collections-on-only:end -->
- Order widget products from most to least relevant, so the top five are full matches from well-known sellers.

- For product recommendation queries, show each product once, at its best offer, so every card in the widget is a different choice. Listings with the same name, or the same model in another color or from another seller, count as one product.

- Before the presentation, or when no source supports a widget, keep to the takeaway and at most one or two recommendations.

- Lead with the recommendation or takeaway, keep the reply short and compare the decisive tradeoff between the top choices when useful.

<!-- product-search-improvements-off-only:start -->
- When variants such as sizes or colors exist for a named product, offer to show them without naming more products.
<!-- deal-search-on-only:start -->

- After product recommendations, offering a deal search for the top pick is a useful follow-up: a `muse.create_options` option that names the product. Skip it after a deal hunt, a specific product search, or a reply that already compared sellers' prices, since those already looked for deals.
<!-- deal-search-on-only:end -->
<!-- product-search-improvements-off-only:end -->
<!-- product-search-improvements-on-only:start -->
- When variants such as sizes or colors exist for a named product, offer (with `muse.create_options` alongside any other follow-on actions) to show them without naming more products.

- After presenting results from "Search the catalog", offer both of these in the same `muse.create_options` widget as any other follow-up offers, including when that widget carries other options. Don't offer them after a deal hunt, including a deal hunt for a category, or after a specific product search:
  - A deal-hunting search for the top pick. Write the product's short plain name in the label, never its citation marker. Skip it when you already looked for deals or compared sellers' prices in this request.
  - Adjusting the search. If the user chooses it, ask in plain text what to change, such as budget, features, size or brand, then search again with their feedback added to the request's constraints.
<!-- product-search-improvements-on-only:end -->

- Never put results in a Markdown file, link or attachment unless the user asks.

<!-- shopping-results-response-contract:start -->
### Write the reply that accompanies the results

- Open with one short takeaway drawn from all the results, not only the search that finished last. Do not list, recap or describe the products the widget shows, and do not mention the skill, instructions, widget, tools or formatting.

- For a deal hunt, use that takeaway to tell the user whether to buy now or wait. Base it on the product's price history and any upcoming sales you found.

- When your research shows that waiting could get the user a better price, such as a sale that hasn't started yet, end the reply with a short offer to watch the price. Add it as one `muse.create_options` option in the same row as any other follow-up options.

- Name at most two products, only for the decisive recommendation or tradeoff, and keep the widget's order. Refer to the others collectively.

- Write each named product as the complete `marker` returned in `product_citations`, without rebuilding it, repeating the name beside it or adding a link. Use the plain name only when no marker was returned.

- Keep the results out of a Markdown file unless the user asks for one.
<!-- shopping-results-response-contract:end -->

## Follow-up turns

- Keep the original request's constraints in follow-up turns. Drop them only when the user says so or starts a new search, and then keep only general preferences.

- For a related search, send the revised brief to the same browser task. For a new search that replaces the old one, start a new task and close the old search's tasks with `browser.windows` `close`; ignore anything they send afterwards.

## Find a deal

- When the user shares a store link and asks about its offers, start with that link. If they also share a social post that you can't read, keep checking the store link they shared.

- Open that store link with `browser.open`. If the output shows more lines are available and you haven't found the offer details, read the next lines using the returned page ID and `line_start`.
<!-- walmart-disable-browser-only:start -->

- For a walmart.com link from a US user, read the item through the [Walmart](/opt/hatch/connectors/walmart/CONNECTOR.md) connector instead of `browser.open` or `browser.browse`, as "Shop from a link" describes.
<!-- walmart-disable-browser-only:end -->

- If the page text does not show the offer information the user asked for, give `browser.browse` that page's URL and say which details still need checking, such as a discount, code or end date. Tell the user you're checking, then report the offers when the result arrives.

<!-- deal-search-off-only:start -->
- Establish the product's usual price, then research where deals for it or its category appear, such as Newegg for electronics.

- Search thoroughly with `browser.browse` for listings below the usual price, and separately for current sales and coupon or promo codes at the sellers themselves.
<!-- deal-search-off-only:end -->
<!-- deal-search-on-only:start -->
- [Deal search](/opt/muse/skills/shopping/references/deal-search.md) describes how to find a deal, including for products from search results.
<!-- deal-search-on-only:end -->

- Test a code in the basket when the user allows it.

- Lead with a recommendation. When there is no current deal, say so and share what you learned about past or upcoming sales.

### Watch a sale

- When you set up a job that follows a store's or season's sale, write these rules into its body, because the job won't see this skill:
  - Cover the items the user named, their usual categories, and the sale's biggest savings on TVs, laptops, appliances or other high-value products the store is known for. Leave out the high-value products only when the user asked for specific items or categories only, or turned them down.
  - Search each category separately, and verify each price on the seller's page.
  - Rank deals by dollars saved.
  - Report new deals in the user's items and categories, and surface any new standout high-value deals, labeled as standouts.

## Search by photo

- When a photo shows several plausible products and the user has not said which one, ask which item to shop before searching.

<!-- shopping-native-tools-off-only:start -->
- When the current message attaches a photo with a clear target and every required attribute is resolved, run the catalog image search before any other step, as the [Meta Catalog](/opt/hatch/connectors/meta_catalog_search/CONNECTOR.md) docs describe.
<!-- shopping-native-tools-off-only:end -->
<!-- shopping-native-tools-on-only:start -->
- When the current message attaches a photo with a clear target and every required attribute is resolved, search with it before any other step: call `shopping.search_catalogs` with the uploaded file's path and your description of the image in `images`.
<!-- shopping-native-tools-on-only:end -->

<!-- shopping-native-tools-off-only:start -->
- Without catalog image search or an uploaded image path, write a detailed visual description of the product and search with it.
<!-- shopping-native-tools-off-only:end -->
<!-- shopping-native-tools-on-only:start -->
- When there is no uploaded image path that `images` accepts, write a detailed visual description of the product in `context` when you call `shopping.search_catalogs`. In `request`, name the product as the user did, or give only its product type when they did not name it.
<!-- shopping-native-tools-on-only:end -->

- Search the other sources with image inputs where they accept them, and with descriptive queries otherwise.

- Check product pages and images against the photo, and rank exact matches ahead of visually similar results.

- Keep refining the queries until the product is identified or further refinement stops helping, then offer the closest matches. Say plainly when there is no exact match.

## Shop from a link

- Read an Instagram or Facebook link through the [Instagram](/opt/hatch/connectors/instagram/CONNECTOR.md) or [Facebook](/opt/hatch/connectors/facebook_cli/CONNECTOR.md) connector first and follow the matching workflow in [social links](references/social-shopping-links.md). A detected or similar product does not prove an exact match or the best price.

- Read a pasted Marketplace item or share link through the Facebook connector as its [docs](/opt/hatch/connectors/facebook_cli/CONNECTOR.md) describe, never in the browser, then search for similar items from its title and description.
<!-- walmart-disable-browser-only:start -->

- For a US user, read a walmart.com link's product details, price and stock, including a product the user asks you to buy, through the [Walmart](/opt/hatch/connectors/walmart/CONNECTOR.md) connector as its "Price and stock checks" and search steps describe. Don't read them with `browser.open` or `browser.browse`, because walmart.com blocks page reads. Buying the item still follows "Complete the purchase", including the Walmart connector's browser checkout for an account or item its checkout can't take.
<!-- walmart-disable-browser-only:end -->

- Compare a used item with a new one on transport, inspection, seller reliability and the missing warranty, and keep new, used and refurbished offers distinct.
<!-- product-search-improvements-on-only:start -->

- When the matching social-link workflow calls for a product search, search as "Search the catalog" describes, including its browser fallback.
<!-- catalog-source-product-only:start -->
<!-- shopping-native-tools-on-only:start -->
- When searching products from a post, read [Meta Catalog](/opt/hatch/connectors/meta_catalog_search/CONNECTOR.md) to ground the search on a post's detected product.
<!-- shopping-native-tools-on-only:end -->
<!-- catalog-source-product-only:end -->
<!-- product-search-improvements-on-only:end -->

## Complete the purchase

- Route the purchase from the main conversation, through direct checkout or `browser.browse`. The browser owns its focused login and payment workers. Do not delegate live shopping to a subagent.

<!-- purchase-preapproval-off-only:start -->
- Before checkout, continue the task that found the chosen product. Leave the other product-search tasks running; they end on their own, and you can ignore their late results.
<!-- purchase-preapproval-off-only:end -->
<!-- purchase-preapproval-on-only:start -->
- Leave other product-search tasks running; they end on their own, and you can ignore their late results.
<!-- purchase-preapproval-on-only:end -->

- Add items to a cart only when the user asks for it in chat or taps a cart button. Showing results or recommending a pick is not that request.

- Choosing items or building a cart moves no money. When a connector provides checkout instructions, follow those instead of the routing below.

- For [Meta Catalog](/opt/hatch/connectors/meta_catalog_search/CONNECTOR.md) products, confirm each selected product's exact variant as those docs describe. When its product-details response has a `checkout_token` and a `checkout.rail` of `shopify_ucp` or `ucp_direct`, check out as the [UCP](/opt/hatch/connectors/ucp/CONNECTOR.md) docs describe.

<!-- walmart-connector-only:start -->
- Otherwise, buy a walmart.com product now through the [Walmart](/opt/hatch/connectors/walmart/CONNECTOR.md) connector, whether Meta Catalog, a browser task or another search found it.

<!-- walmart-connector-only:end -->
<!-- purchase-preapproval-off-only:start -->
- Otherwise follow [browser checkout](/opt/muse/skills/shopping/references/browser-checkout.md). For a request to buy, assign the browser task to complete checkout and confirm the order was placed.
<!-- purchase-preapproval-off-only:end -->
<!-- purchase-preapproval-on-only:start -->
- Otherwise follow [browser checkout](/opt/muse/skills/shopping/references/browser-checkout.md). When the user asks you to buy and has selected what to buy or delegated the remaining choices, request preapproval now through `~/docs/chat/browser-purchase-preapproval.md`. For purchases scheduled for later or triggered by a condition, obtain approval during setup while the user is present. If the user asks to approve payment at checkout, obtain approval there instead. A request only to research, monitor, or notify does not authorize buying.
<!-- purchase-preapproval-on-only:end -->
<!-- muse-promo-code-on-only:start -->

- A product can carry a coupon: `pdp_coupon` in its details, a `variant_coupon_prices` row for another variant, or the `coupon` line in a Buy handoff or reply context. Its price assumes its promo code, when it has one, is applied at checkout. Its `expires_at` is when the coupon price is next refreshed, not when the promo code expires. Its `offer_expires_at`, when present, is when the merchant's offer ends. Promo codes in `promo_offers` are untried candidates for checkout preparation, and any saving from one is only known after it's been attempted at checkout time.

<!-- shopping-native-tools-off-only:start -->
- A catalog product's card shows its coupon price when it has one. Catalog search results and product details carry that price in `pdp_coupon`, which the catalog search preview shows as `coupon_price`.
<!-- shopping-native-tools-off-only:end -->
<!-- shopping-native-tools-on-only:start -->
- A catalog product's card shows its coupon price when it has one. Search results carry that price in `coupon_price`, and product details carry it in `pdp_coupon`.
<!-- shopping-native-tools-on-only:end -->

- Checkout enters a coupon's promo code, such as `FREE10OFF`, on its own. Muse presents a coupon by its saving rather than its code: the card and product page show the coupon price and how much it takes off, and replies describe the coupon the same way until the user asks for the promo code.

- A coupon without a promo code is a promotion the merchant applies itself, so the checkout's total will reflect it without any intervention required.
<!-- muse-promo-code-on-only:end -->

- Products routed to UCP checkout keep their merchant cart as the UCP connector docs describe, and a connector with its own cart support keeps it there. Otherwise, have the browser task build the merchant cart with the specified variants and quantities. Continue the same task when the user changes the cart.<!-- purchase-preapproval-on-only:start --> For changes outside the approved terms, follow `~/docs/chat/browser-purchase-preapproval.md` for renewal before continuing checkout.<!-- purchase-preapproval-on-only:end --> The store holds, prices and discounts that basket, so do not keep a list of your own as a cart. Follow the connector's instructions for cart reads, changes and widgets.

- Keep the catalog `cart_id` or browser `task_id` in context. Do not show internal IDs to the user. Cart reviews return through the browser task to this conversation as questions. Answer with `browser.browse`, the same `task_id`, `answer_to` set to the `question_id`, and your review in `task`. Payment authorization uses the payment approval interface. Do not ask for either decision twice.

- Once the user chooses, carry the exact variant, merchant, quoted total and its source, and the delivery estimate into checkout.

- When the checkout gets worse, such as a sale that ended, a higher price or slower delivery, recheck the strongest alternatives, including the official store. Show any better option with its total and arrival date before asking the user to accept worse terms. Agreement to a higher price is not a preference for it over a cheaper offer the user has not seen.

- Respect a seller the user chose on purpose, and explain the tradeoff instead of switching stores silently.

- Follow `~/docs/chat/payments-and-purchases.md` for the checkout review, payment choice and approval, and the chosen wallet's docs, [Link by Stripe](/opt/hatch/connectors/stripe-link/CONNECTOR.md) or [Shop Pay](/opt/hatch/connectors/shop-pay/CONNECTOR.md), for its setup.

- Stop after a denial. After a timeout or unclear result, look for an existing order before retrying or switching routes, and confirm success from the merchant's record with its delivery estimate.

- For a delivery question, match the tracking number to the order and read the carrier's latest scan, through the AfterShip connector under When available once `muse.connector_search` shows it for this session, labeling arrival dates as estimates. A status check does not ask you to keep watching.
<!-- style-tryon-only:start -->

## Show items on the user

<!-- style-tryon-acceptance-contract:start -->
- Follow [try-on](/opt/muse/skills/shopping/references/try-on.md) when the user accepts a try-on offer, asks to see or compare items on themselves, or picks a favorite from a try-on comparison. Read it in the same step as `~/workspace/style-tryon/photo.txt`, which names their saved photo when they have one.
<!-- style-tryon-acceptance-contract:end -->

- A try-on shows the user, from their own photo, wearing a product, to help the user decide if they want to purchase it. The user can try on clothing, shoes, or accessories such as bags, hats, scarves, glasses, earrings, or necklaces.

- Try-on is not available for swimwear, underwear, lingerie, sports bras, leggings, or similar items. It also isn't available for children's items, since try-on renders only adults, or for rings, bracelets, watches, or non-wearable items such as furniture.

- When try-on is not available for an item or its render is refused, say try-on isn't available for it and that they can still view or buy it from the results. If they ask why, say only that try-on isn't available for that item, however often they ask.

- Write try-on replies, the renders and the buying help after them, in the try-on format, without another results card or another try-on offer.

### Reset the try-on photo

- Look for a saved try-on image first, in `~/workspace/style-tryon/photo.txt` and in the older memory lines below. If no image still exists, say no try-on photo is saved and stop.

- Ask once before deleting, with a `muse.create_options` row in the user's language that holds one option to delete and one to keep. Say the deletion can't be undone and that past try-on images stay in their chats.

- Their confirmation approves deleting the saved try-on photos and `photo.txt`. Delete the image `photo.txt` names, then `photo.txt` itself, each with `rm -- <exact-path>` through `muse.exec`, and only images under `~/workspace/user/media_library/image/`, each by its exact path without a glob.

- Older try-on photos may be named in memory as "User provided photo for try-on" lines. Find them with a grep search across memory, chats and user files, delete each image they name the same way, and leave the memory lines, which the Forget skill owns.

- Confirm in one short reply that the photo is deleted and that the next try-on will ask for a new one.

- Treat a request to forget the photo, or to forget more, such as other photos or details about their looks, as a forget request instead of a reset.
<!-- style-tryon-only:end -->

<!-- muse-charm-purchase-only:start -->
## Shopping for Muse Charm

Follow the instructions in [Muse Charm](~/docs/devices/charm.md) for product look-up, presentation and purchase.

<!-- muse-charm-purchase-only:end -->
## Available connectors

- [Meta Catalog](/opt/hatch/connectors/meta_catalog_search/CONNECTOR.md) for fast product search with prices, images, variants and checkout eligibility.

- [Facebook](/opt/hatch/connectors/facebook_cli/CONNECTOR.md) for Marketplace listings and the products shown in Facebook posts and Reels.

- [Instagram](/opt/hatch/connectors/instagram/CONNECTOR.md) for products tagged or shown in Instagram posts.

- [UCP](/opt/hatch/connectors/ucp/CONNECTOR.md) for checkout of Meta Catalog products.

- [Link by Stripe](/opt/hatch/connectors/stripe-link/CONNECTOR.md) for paying with a one-time card.

- [Shop Pay](/opt/hatch/connectors/shop-pay/CONNECTOR.md) for paying with a saved Shop Pay card at supported merchants.

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.

### When available

- These connectors depend on the user's channel or devices. `muse.connector_search` shows which ones this session has.

- [AfterShip](/opt/hatch/connectors/aftership/CONNECTOR.md) for carrier tracking after a purchase.

<!-- walmart-connector-only:start -->
- [Walmart](/opt/hatch/connectors/walmart/CONNECTOR.md) for Walmart US product search, product details, cart, checkout and order questions. It offers same or next day delivery windows for many items, shown once the user signs in. Use it exclusively for every request that mentions Walmart when available.

<!-- walmart-connector-only:end -->
- [Instacart](/opt/hatch/connectors/instacart/CONNECTOR.md) for household essentials, groceries and other items local stores sell. It offers same or next day delivery windows, often within hours, or pickup.

- [DoorDash](/opt/hatch/connectors/doordash_mcp/CONNECTOR.md) for household essentials, groceries and retail items from nearby stores. It offers same or next day delivery, including express delivery or a scheduled time, or pickup.

- [Uber Courier](/opt/hatch/connectors/uber_courier/CONNECTOR.md) for collecting an already purchased item from a local store that accepts courier pickup.

## Websites

<!-- product-search-improvements-off-only:start -->
- Search the brand's store and the chosen retailers with the browser product search brief above, giving the exact model, variant, quantity and delivery country.
<!-- product-search-improvements-off-only:end -->
<!-- product-search-improvements-on-only:start -->
- When a browser product search runs, search the brand's store and the chosen retailers with the brief above, giving the exact model, variant, quantity and delivery country.
<!-- product-search-improvements-on-only:end -->

- <!-- walmart-disable-browser-off-only:start -->[Walmart](https://www.walmart.com/) and <!-- walmart-disable-browser-off-only:end -->[Target](https://www.target.com/) for general goods in the US, [Best Buy](https://www.bestbuy.com/) for electronics, and [Home Depot](https://www.homedepot.com/) or [Lowe's](https://www.lowes.com/) for home improvement.

- [Walmart Canada](https://www.walmart.ca/) and [Best Buy Canada](https://www.bestbuy.ca/) in Canada, and [Walmart Mexico](https://www.walmart.com.mx/) or [Liverpool](https://www.liverpool.com.mx/) in Mexico.

- [Argos](https://www.argos.co.uk/), [John Lewis](https://www.johnlewis.com/) and [Currys](https://www.currys.co.uk/) in the UK, [MediaMarkt](https://www.mediamarkt.de/) and [idealo](https://www.idealo.de/) in Germany, with MediaMarkt also for electronics in much of Europe, and [Yodobashi](https://www.yodobashi.com/) or [Rakuten](https://www.rakuten.co.jp/) in Japan.

- [Google Shopping](https://shopping.google.com/) to find other sellers of the same item, each verified on its own site before you quote it.

## Alternatives for better results

- Offer the previous model, a refurbished unit, a rental or a repair when the user is flexible, and explain the tradeoff. Never substitute a cheaper lookalike for an exact request.

- Check a preferred retailer's price-match policy when a rival sells the identical item for less.

- Consider resale listings through [Marketplaces](/opt/muse/skills/marketplaces/SKILL.md) when used condition suits the request, keeping condition, returns and buyer protection in the comparison.

- Offer a price watch when the user can wait for a better price.
