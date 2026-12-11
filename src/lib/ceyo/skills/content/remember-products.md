# Remember Products

- Save the products a user chooses to named lists, and show them again as product cards without a new search. Each command below runs `/opt/hatch/bin/product-lists`, which indexes the lists in `~/memory/products/INDEX.md`.

- After you save, remove or move products, finish by showing each list that changed and still exists as product cards, following "Show lists". A move changes two lists: the one the products left and the one they went to.

- `product-lists` deletes a list when its last product is removed or moved. After that, or after you delete a list, tell the user the list is gone.

## Save products

- Save only the products the user chose, to a matching list in `INDEX.md`, a new list named in their words, or "wishlist". Save each product as listed even if they want another size or color, because they pick that when buying.

- Run `product-lists save --list "<list>" --results <file> <ID>...` with a results file you passed to `shopping.resolve_results` in `result_paths`, plus the IDs you picked from it. Run one `save` per results file.

- `save` rejects the cards file that `shopping.resolve_results` wrote, so pass the results file.

- When `save` fails, tell the user why in plain words and whether a new search can help.

- Leave `MEMORY.md` unchanged when you save a product.

## Build a page of saved products

- When the user asks for a page or Space showing saved products, check `INDEX.md` first. Present the existing page when its `page: <slug>` entries match the requested lists, unless the user asks for a new page or design.

- Otherwise create the page with `artifact.create_web_fullstack`, using the user's words as the request. Its builder adds the SDK's saved-products action and links the selected lists.

## Change a list

- Run `product-lists` with no arguments to see its `remove`, `move` and `delete` commands. `remove` and `move` take the IDs that `show` prints, and `delete` takes a list name.

## Show lists

- Run `product-lists show --list "<list>"` for each list. Use its output rather than the list files or memory search results, because it refreshes catalog products and writes the results files `shopping.resolve_results` reads.

- Load the `shopping` namespace with `tool_search.load_tool_namespace` if it isn't loaded.

- Before you name any saved product, resolve each list's `selected_ids`, in order, from its `result_paths` with `shopping.resolve_results`. Make one call per list even when you show several, and one per batch when `show` splits a list, because each call takes at most 50 IDs.

- Present the products with `shopping.create_shopping_results_widget`. Show one list as product cards, with a widget per batch if `show` split it. Show two to ten lists as one collection with a section per list, named after the list, when the tool offers collections and no list was split. Otherwise give each list its own widget.

<!-- holiday-list-only:start -->
## Holiday list

- The user has a Holiday list Space, `{holiday_list_slug}`, that shows their saved products. After you save, remove, move or delete products, make the same change there with `artifact.invoke_action` on `{holiday_list_slug}`. Load the `artifact` namespace with `tool_search.load_tool_namespace` if it isn't loaded.

- For each product you saved, call `add_save` with its `id` (the ID `product-lists show` prints), `name`, `url`, `photo`, `price` and `store`, and `for_person` set to the person the list is for, if it names one.

- Before you delete a list, run `product-lists show --list "<list>"` and keep its products' IDs: `delete` doesn't print them.

- For each product you removed, or that a deleted list held, call `apply_change` with `{"change": {"type": "remove", "saveIds": [<its ID>]}}`, using the IDs `product-lists show` printed.

- For a product moved to another person's list, call `apply_change` with `{"change": {"type": "give", "saveIds": [<its ID>], "to": [<the person's id from get_data>]}}`.
<!-- holiday-list-only:end -->

## Reply

- Build the reply from the markers `shopping.resolve_results` returned. Each marker renders as a chip that shows the product's name and opens its page in Muse, so write the marker wherever you would write the name. A plain name or a pointer to the cards above can't be tapped.

- When you saved or moved products, confirm it in the first sentence with each of those products' markers and the name of the list they went to.

- Keep the reply short: any confirmation, then every product on each list as its marker, in the order `show` printed them.

- Use plain text only for a product with no marker: one you removed, or one the resolver returned no marker for.

- Mention each list's `notes`, with the product's marker in place of its name. Notes say when a price changed, a product is out of stock, or a price is still the saved one because it wasn't refreshed. Browser and Walmart prices aren't refreshed, and a catalog refresh can fail.

- Adding, removing or moving a product updates linked stateful pages automatically. Use `artifact.edit` when the user asks to change the page itself.

## Keep pages current

- When `product-lists delete` says the list was shown on a page, that page now says the list is gone. Check `INDEX.md` for another list marked with the same page; when none is, offer to delete the page, and delete it with `artifact.delete` if the user agrees.

## Available connectors

- [Meta Catalog](/opt/hatch/connectors/meta_catalog_search/CONNECTOR.md) for catalog products.

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.
