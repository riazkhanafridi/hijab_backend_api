// ============================================
// USER DTO
// ============================================
export const userDTO = (user) => ({
  userId: user?.userId,
  firstName: user?.firstName,
  lastName: user?.lastName,
  email: user?.email,
  phone: user?.phone,
  profileImage: user?.profileImage,
  role: user?.role,
  status: user?.status,
  emailVerified: user?.emailVerified,
  shippingAddress: user?.shippingAddress,
  postalCode: user?.postalCode,
  city: user?.city,
  country: user?.country,
  lastLogin: user?.lastLogin,
  createdAt: user?.createdAt,
});

// ============================================
// CATEGORY DTO
// ============================================
export const categoryDTO = (category) => ({
  categoryId: category?.categoryId,
  name: category?.name,
  image: category?.image,
  description: category?.description,
  status: category?.status,
  createdAt: category?.createdAt,
  updatedAt: category?.updatedAt,
});

// ============================================
// PRODUCT DTO
// ============================================
export const productDTO = (product) => ({
  productId: product?.productId,
  name: product?.name,
  description: product?.description,
  price: product?.price,
  stock: product?.stock,
  images: product?.images || [],
  colors: product?.colors || [],
  sizes: product?.sizes || [],
  status: product?.status,
  rating: product?.rating,
  reviewCount: product?.reviewCount,
  category: product?.Category
    ? {
        categoryId: product.Category.categoryId,
        name: product.Category.name,
      }
    : null,
  createdAt: product?.createdAt,
  updatedAt: product?.updatedAt,
});

// ============================================
// REVIEW DTO
// ============================================
export const reviewDTO = (review) => ({
  reviewId: review?.reviewId,
  rating: review?.rating,
  title: review?.title,
  comment: review?.comment,
  status: review?.status,
  helpful: review?.helpful,
  unhelpful: review?.unhelpful,
  user: review?.User
    ? {
        userId: review.User.userId,
        firstName: review.User.firstName,
        lastName: review.User.lastName,
        profileImage: review.User.profileImage,
      }
    : null,
  product: review?.Product
    ? {
        productId: review.Product.productId,
        name: review.Product.name,
      }
    : null,
  createdAt: review?.createdAt,
  updatedAt: review?.updatedAt,
});

// ============================================
// CART DTO
// ============================================
export const cartDTO = (cart) => ({
  cartId: cart?.cartId,
  items: cart?.items || [],
  totalItems: cart?.totalItems,
  subtotal: cart?.subtotal,
  tax: parseFloat((cart?.subtotal * 0.05).toFixed(2)),
  shippingCost: cart?.subtotal > 0 ? 50 : 0,
  total: parseFloat(
    (cart?.subtotal + cart?.subtotal * 0.05 + (cart?.subtotal > 0 ? 50 : 0)).toFixed(2)
  ),
  updatedAt: cart?.updatedAt,
});

// ============================================
// WISHLIST DTO
// ============================================
export const wishlistDTO = (wishlist) => ({
  wishlistId: wishlist?.wishlistId,
  product: wishlist?.Product ? productDTO(wishlist.Product) : null,
  addedAt: wishlist?.createdAt,
});

// ============================================
// ORDER ITEM DTO
// ============================================
export const orderItemDTO = (item) => ({
  productId: item?.productId,
  name: item?.name,
  price: item?.price,
  quantity: item?.quantity,
  size: item?.size,
  color: item?.color,
  image: item?.image,
  itemTotal: parseFloat((item?.price * item?.quantity).toFixed(2)),
});

// ============================================
// ORDER DTO
// ============================================
export const orderDTO = (order) => {
  const orderItems = Array.isArray(order?.items) ? order.items : [];

  const result = {
    orderId: order?.orderId,
    orderNumber: order?.orderNumber,
    items: orderItems.map((item) => orderItemDTO(item)),
    shippingAddress: order?.shippingAddress,
    postalCode: order?.postalCode,
    city: order?.city,
    country: order?.country,
    phone: order?.phone,
    email: order?.email,
    subtotal: order?.subtotal,
    tax: order?.tax,
    shippingCost: order?.shippingCost,
    totalAmount: order?.totalAmount,
    paymentMethod: order?.paymentMethod,
    status: order?.status,
    notes: order?.notes,
    cancelReason: order?.cancelReason,
    user: order?.User
      ? {
          userId: order.User.userId,
          firstName: order.User.firstName,
          lastName: order.User.lastName,
          email: order.User.email,
        }
      : null,
    createdAt: order?.createdAt,
    updatedAt: order?.updatedAt,
  };

  // Only include trackingNumber if it has a value
  if (order?.trackingNumber) {
    result.trackingNumber = order.trackingNumber;
  }

  return result;
};

// ============================================
// ORDER WITH ITEMS DTO (For detailed view)
// ============================================
export const orderWithItemsDTO = (order, itemsDetailsMap = {}) => {
  const orderItems = Array.isArray(order?.items)
    ? order.items
    : typeof order?.items === "string"
    ? JSON.parse(order.items || "[]")
    : [];

  const result = {
    orderId: order?.orderId,
    orderNumber: order?.orderNumber,
    items: orderItems.map((item) => ({
      ...orderItemDTO(item),
      productDetails: itemsDetailsMap[item.productId] || null,
    })),
    shippingAddress: order?.shippingAddress,
    postalCode: order?.postalCode,
    city: order?.city,
    country: order?.country,
    phone: order?.phone,
    email: order?.email,
    subtotal: order?.subtotal,
    tax: order?.tax,
    shippingCost: order?.shippingCost,
    totalAmount: order?.totalAmount,
    paymentMethod: order?.paymentMethod,
    status: order?.status,
    notes: order?.notes,
    cancelReason: order?.cancelReason,
    createdAt: order?.createdAt,
    updatedAt: order?.updatedAt,
  };

  // Only include trackingNumber if it has a value
  if (order?.trackingNumber) {
    result.trackingNumber = order.trackingNumber;
  }

  return result;
};
