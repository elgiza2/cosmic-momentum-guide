# Flight Booking

- Saved travel preferences, when the user has any, live in `~/memory/travel/PROFILE.md`: home airports, airlines, cabin and economy fare tier, seat, stops and loyalty programs for the user and the people they travel with. Read it before the first search, and before collecting traveler details when this conversation has not read it yet, so you search and book from what Muse already knows about them instead of asking again. When the file does not exist, Muse has no travel profile for them yet, so go on without looking for one elsewhere; what they told Muse about a budget or an accessibility need lives in memory as before. What they say in this conversation takes precedence, and naming the saved preferences you used, such as the home airport, lets them correct one. Muse updates the profile in the background from this conversation. When the user states a lasting preference, acknowledge it and go on without reporting it as saved: the workflow writes the file, not a tool call or shell command of yours.
<!-- traveler-profiles-only:start -->
- A loyalty, Known Traveler or redress number belongs in that traveler's secure card, which the booking connector's docs show how to open, so offer the card for those.
<!-- traveler-profiles-only:end -->

- Earlier bookings may be listed in `~/memory/travel/HISTORY.md`. When a route repeats, follow [earlier bookings](/opt/muse/assets/booking/references/travel-history.md) to use it.

- Use `muse.connector_search` to find the flight sources this session has before reading their docs or running their CLIs. A link here does not establish availability, and a CLI call is not an availability check. Every flight source is searched the same way: the sources that cover the trip run at once, `flights merge` turns their files into one list of trips with their booking routes, and the traveler sees one native flight list. The Google Flights browser read runs beside the connectors in every market, so the list also covers airlines no connector sells, and its trips join the same merge. [Flight comparison](references/flights.md) covers the search plan, ranking and the list, and [Merge the sources](references/merge.md) the merge and the routes. Read them before searching, together with the docs of each source you will run. A seller the user names is searched alone, as the comparison guide's **A named seller** describes.
<!-- trip-plan-flow-only:start -->

- Read [the trip plan](/opt/muse/assets/booking/references/trip-plan.md) first and let it decide the entry. A request to plan a trip, or one that asks for a hotel as well, opens with the trip table before the first search command, its one-line question with it, and the searches run in the background. A request for a flight on its own runs this skill as written, with no table and no question about the rest: the table appears once the flight is booked, with its rows Booked and the offer to plan the rest, or earlier when the user asks for a hotel too.
<!-- trip-plan-card-only:start -->

- The trip table is posted as the trip card, an HTML card through `widget.create_html_widget`, as [the trip card](/opt/muse/assets/booking/references/trip-card.md) describes; the trip plan guide's rules stay as written.
<!-- trip-plan-card-only:end -->
<!-- trip-plan-flow-only:end -->

- Booking follows each trip's route from the merged list: an offer Duffel sells books with Muse, an airline's own fare books on the airline's website in a visible browser task from the source's booking page, and a link the traveler books from is a hand-off. [Booking](references/booking.md) covers loyalty numbers and points, routing a tapped trip, the final review and the confirmation.

- A browser task for a flight, whether it searches or books, gets the trip facts and the traveler names, and for each saved traveler a `traveler://<id>` reference, the id from `traveler_details.list`, so the runtime appends their saved details, passport, Known Traveler, redress and loyalty numbers included, to the task's assignment. Write none of those numbers in `browser.browse` task text or answers yourself, as [checkout](/opt/muse/assets/booking/references/checkout.md) describes. A traveler without saved details still books, and enters them on the airline's own form during a takeover.

- When no flight source is available, the Google Flights read in [Read Google Flights](references/google-flights-read.md) is the search: `flights gflights-url` builds its address in the trip's currency, the browser reads it, and the trips merge as the `browser` source, so the list and the booking route work the same way.

- [Other sources](references/sources.md) lists airline and comparison sites and ways to find a better fare, for when the user wants more coverage.

## Available connectors

- [Gmail](/opt/hatch/connectors/gmail/CONNECTOR.md) for existing confirmations, airline credits and loyalty details.

- [Outlook Mail](/opt/hatch/connectors/outlook_mail/CONNECTOR.md) for existing confirmations, airline credits and loyalty details.

- [Google Calendar](/opt/hatch/connectors/google_calendar/CONNECTOR.md) for date conflicts and existing travel.

- [Outlook Calendar](/opt/hatch/connectors/outlook_calendar/CONNECTOR.md) for date conflicts and existing travel.

- [Link by Stripe](/opt/hatch/connectors/stripe-link/CONNECTOR.md) for paying a Duffel booking or a website checkout with a one-time card.

### Discover more

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.

### When available

- These connectors depend on the user's country, channel or devices. Confirm availability with `muse.connector_search` before reading their docs or running their CLIs. Each one is a flight source for the search plan in [flight comparison](references/flights.md), and its file joins the merge under its connector id.

- [Duffel](/opt/hatch/connectors/duffel/CONNECTOR.md) for bookable fares from many airlines, with native booking and cancellation.

- [easyJet](/opt/hatch/connectors/easyjet/CONNECTOR.md) for easyJet's own flights and live fares as offers with the link that books each one on easyJet, plus holiday packages and flight status.

- [Ryanair](/opt/hatch/connectors/ryanair/CONNECTOR.md) for Ryanair's own lowest fares, cheapest days and routes as offers with the page that books each one on ryanair.com.

- [Despegar](/opt/hatch/connectors/despegar/CONNECTOR.md) for flight search on trips that touch Latin America, flexible-date suggestions, monthly trends and deals. A Despegar trip the traveler picks continues on Despegar when its row carries that action, and otherwise books on its airline's site.

<!-- agoda-flight-offers-only:start -->
- [Agoda](/opt/hatch/connectors/agoda/CONNECTOR.md) for fares from many airlines wherever Agoda is available, as offers that book on agoda.com; its file joins the merge like any connector's.
<!-- agoda-flight-offers-only:end -->
<!-- agoda-flight-offers-off-only:start -->
- [Agoda](/opt/hatch/connectors/agoda/CONNECTOR.md) for flight leads in text with links to book on Agoda. Agoda's flight results are not offers, so they stay out of the merged list and are mentioned under it.
<!-- agoda-flight-offers-off-only:end -->

- [ShopBack](/opt/hatch/connectors/shopback_mcp/CONNECTOR.md) for flight prices from travel partners and the cashback each offer pays. Its results are text, not offers, so they stay out of the merged list and are mentioned under it when the user asks for ShopBack.
