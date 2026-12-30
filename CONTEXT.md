# Next Airlines

The website of a fictional airline that flies small turboprops between invented islands, built as a Next.js and Turborepo starter. It grows one feature at a time, and explains the practices behind each one.

Until its first version is online, the live site still shows the Experiments. Their vocabulary is in this file at the `experiments-final` tag.

## The airline

**Next Airlines**:
The fictional company whose website this is. It is not affiliated with Next.js or Vercel.
_Avoid_: Next Isle, Next Air, Nextjs Airlines

**The Tamarinds**:
The invented archipelago where Next Airlines flies. All of it is in one time zone.
_Avoid_: The network, the region

**Island**:
A place in the Tamarinds that Next Airlines flies to and from.
_Avoid_: Destination, airport, city

**Logo**:
The name of an Island, or of the Tamarinds, drawn in lettering and colours of its own. An Island's Logo has a simple version for the map and a full one for when the Island is chosen.
_Avoid_: Wordmark, emblem, badge

**Air route**:
A pair of Islands linked by direct Flights. It has no date and no time.
_Avoid_: Route alone (Next.js has its own routes), line, connection

**Flight**:
One departure on an Air route, on a given date and time, always direct.
_Avoid_: Trip, journey, Air route

**Passenger**:
A person who travels on a Flight.
_Avoid_: User, customer, client

**Booking**:
A Passenger's place on a Flight, found again with its booking reference and without an account.
_Avoid_: Order, reservation, ticket

**Ticket**:
The paper a Passenger fills in on the site. It is a preview: it holds no Seat and makes no Booking.
_Avoid_: Booking, boarding pass

**Stub**:
The end of a Ticket that the Passenger tears off to confirm. The torn ones are kept in the browser, under "My trips".
_Avoid_: Receipt, coupon

**Seat**:
One numbered place on a Flight, held by at most one Booking.
_Avoid_: Place, spot

**Operations**:
The airline's staff, who delay or cancel Flights, and the app they use to do it.
_Avoid_: Admin, back office, dashboard

## The learning layer

**Visitor**:
A person who explores the site to learn how it is built. The same person is a Passenger when they book.
_Avoid_: User, reader, student

**Chapter**:
The record of one feature: what the airline needed, before and after for the Passenger, before and after in the code, and why it was done this way.
_Avoid_: Experiment, lesson, article, Step

**Story**:
All the Chapters in order, from the first page to the latest feature.
_Avoid_: Changelog, course, blog

**Behind this page**:
The panel, opened by a small button, that shows the Chapters about the current page.
_Avoid_: X-ray, sidebar, help
