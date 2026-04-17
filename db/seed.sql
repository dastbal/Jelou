-- Seed data for B2B Orders System

-- Customers
INSERT INTO `customers` (`name`, `email`, `phone`) VALUES
('John Doe', 'john.doe@example.com', '+1234567890'),
('Jane Smith', 'jane.smith@example.com', '+0987654321'),
('ACME Corp', 'ops@acme.com', '+1122334455');

-- Products
INSERT INTO `products` (`sku`, `name`, `price_cents`, `stock`) VALUES
('SKU-001', 'Wireless Mouse', 2500, 100),
('SKU-002', 'Mechanical Keyboard', 8500, 50),
('SKU-003', 'Gaming Monitor', 45000, 20),
('SKU-004', 'USB-C Cable', 1500, 500);

-- Sample Order (CREATED)
INSERT INTO `orders` (`customer_id`, `status`, `total_cents`) VALUES
(1, 'CREATED', 11000);

INSERT INTO `order_items` (`order_id`, `product_id`, `qty`, `unit_price_cents`, `subtotal_cents`) VALUES
(1, 1, 1, 2500, 2500),
(1, 2, 1, 8500, 8500);

-- Sample Order (CONFIRMED)
INSERT INTO `orders` (`customer_id`, `status`, `total_cents`) VALUES
(3, 'CONFIRMED', 459900);

INSERT INTO `order_items` (`order_id`, `product_id`, `qty`, `unit_price_cents`, `subtotal_cents`) VALUES
(2, 3, 10, 45990, 459900);
