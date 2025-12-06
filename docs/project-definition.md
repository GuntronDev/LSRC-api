# Laser-cut products shop backend

## Goals for this project
- __make working backend for non-existing e-shop, which sells laser-cut products__
- manage e-shop assortment
- process customer orders
- add user favorites
- sort products by categories
- user register/ login

## Project scope
- user registration/login
- product management
    - admin:
        - create new product
        - edit existing product
        - delete product
    - customer:
        - view product list
        - view product details
- product variants
    - admin:
        - create new product variant
        - edit existing variant
        - remove variant
- product categories
    - admin:
        - create new category
        - edit existing category
        - remove category
- product-category relation
    - admin:
        - add product to category
        - remove product from category
    - user:
        - sort products by category
- order
    - order consists of
        - list of products
        - each product has defined
            - variant
            - quantity
        - order status:
            - pending
            - paid
            - shipped
    - user:
        - create order
        - remove item from order
        - add item to order (if pending)
        - edit item in order (if pending)
        - list all theirs orders
        - list order details
    - admin:
        - list all orders
            - list details of order
        - delete order
        - edit order status
- Favorites
    - user:
        - add item to favorites
        - remove item from favorites
        - list all favorites items
    - admin:
        - list user favorites items


## Out of scope of the project
- payment
- order shipment
- inventory management
- product personalization
- complex user settings

## Tech stack
- Backend
    - Node.js
    - Express.js
- Database
    - PostgreSQL

