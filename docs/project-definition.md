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

## Data model
- User
    - id: int, primary key
    - email: string, unique email
    - password: string, Hash of the password
    - role: enum(user/ admin), role of the user

    - /auth/login/ - POST - login
    - /auth/register/ - POST - register new account
    - /users/:id - GET - details of user (admin, user)
    - /users/:id - PUT - edit user details (user)
    - /users/:id - DELETE - delete user (admin, user)

    - 1:N - Order
    - M:N - Product (UserFavorite)
- Product
    - id: int, primary key
    - name: string, name of the product
    - description: description of the product
    - basePrice: decimal, base price of the product

    - /products - GET - list all products
    - /products - POST - create a new product
    - /products/:id - GET - details of teh product
    - /products/:id - PUT - edit product
    - /products/:id - DELETE - delete product

    - 1:N - ProductVariant
    - 1:N - OrderItem
    - M:N - Category (ProductCategory)
    - M:N - User(UserFavorite)
- ProductVariant
    - id: int, primary key
    - product_id: int, relation to Product
    - name: string, name of the variant
    - price: decimal, price of the variant

    - /products/productId/variants - GET - list all variants of a product
    - /products/:productId/variants - POST - create new variant
    - /products/:productId/variants/:id - GET - details of variant
    - /products/:productId/variants/:id - PUT - edit variant
    - /products/:productId/variants/:id - DELETE - delete variant of a product

    - N:1 Product
    - 1:N OrderItem
- Category
    - id: int, primary key
    - name: string, name of the category

    - /categories - GET - list all categories
    - /categories - POST - create new category
    - /categories/:id - GET - get detail of category
    - /categories/:id - PUT - edit category
    - /categories/:id - DELETE - delete category

    - M:N - Product (ProductCategory)
- ProductCategory
    - product_id: int, relation to product
    - category_id: int, relation to category

    /categories/:categoryId/products/:productId - POST - relate product to category
    /categories/:categoryId/products/:productId - DELETE - delete relation (remove product from category)

    - M:N - Product-Category
- Order
    - id: int, primary key
    - user_id: int, relation to user
    - status: enum(pending, paid, shipped), state of the order
    - created_at: datetime, time of creation

    - /orders - GET - list of all orders (admin), list of user orders (user)
    - /orders - POST - create new order
    - /orders/:id - GET - details of an order
    - /orders/:id - PUT - change state of an order
    - /orders/:id - DELETE - delete an order

    - N:1 - User
    - 1:N - OrderItem
- OrderItem
    - id, int: primary key
    - order_id: int, relation to an order
    - product_variant_id, int: relation to product variant
    - quantity: int, number of items

    - orders/:orderId/items - GET - list of items in order
    - orders/:orderId/items - POST - add item to an order
    - orders/:orderId/items/:id - PUT - edit item in order
    - orders/:orderId/items/:id - DELETE - delete item in order

    - N:1 - order
    - N:1 - ProductVariant
- UserFavorite
    - user_id: int, relation to user
    - product_id: int, relation to product

    - /favorites - GET - list all favorites product of user
    - /favorites/:productId - POST - add product into favorites
    - /favorites/:productId - DELETE - remove product from favorites

    - M:N User-Product

## Work plan

### KB2
- creation of node project
- set up PostgreSQL
- create auth
- basic CRUD (Product, ProductVariant, Category)
### KB3
- complete CRUD Product, ProductVariant, Category
- CRUD ProductCategory
### KB4
- CRUD for Order
- CRUD for OrderItem
- CRUD for UserFavorite