import GalleryEditor from "../components/GalleryEditor";
import { itemsFromProduct, payloadFromItems, validateGallery, optimizeUrl } from "../utils/gallery";
import { discardFreshUploads } from "../services/imageApi";
import { useState } from "react";
import API, { getErrorMessage } from "../services/api";
import useApi from "../hooks/useApi";
import { inr } from "../utils/format";
 
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Stack
} from "@mui/material";
 
import AddIcon from "@mui/icons-material/Add";
import SearchGlyph from "../components/SearchGlyph";
import Inventory2Icon from "@mui/icons-material/Inventory2";
import EditRoundedIcon from "@mui/icons-material/EditRounded";
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";
 
import AdminTabs from "../components/AdminTabs";
import "../styles/pages.css";
import { notify } from "../utils/notify";
import { confirmAction } from "../utils/confirm";
 
 
const Products = () => {
 
  const { data: products, reload: getProducts } = useApi("/products", { initial: [] });
 
  const [open, setOpen] = useState(false);
 
  const [editMode, setEditMode] = useState(false);
 
  const [search, setSearch] = useState("");
 
  const [category, setCategory] = useState("");
 
  const [product, setProduct] = useState({
 
    name: "",
    price: "",
    gallery: [],
    category: "",
    description: "",
    stock: ""
  });
 
 
  const handleOpen = () => {
    setOpen(true);
  };
 
  // Cancelling removes pictures that were uploaded in this dialog but never saved, so storage does not fill with orphans.
  const handleCancel = () => {
    discardFreshUploads(product.gallery);
    handleClose();
  };

  const handleClose = () => {
 
    setOpen(false);
 
    setEditMode(false);
 
    setProduct({
      name: "",
      price: "",
      gallery: [],
      category: "",
      description: "",
      stock: ""
    })
 
  }
 
  const handleChange = (e) => {
 
    setProduct({
      ...product,
      [e.target.name]: e.target.value
    });
 
  };
 
  const saveProduct = async () => {

    // The same rules the server applies, so the admin gets a clear message straight away.
    const price = Number(product.price);
    const stock = Number(product.stock);

    if (!product.name.trim()) {
      notify("Product name is required");
      return;
    }

    if (!Number.isFinite(price) || price <= 0) {
      notify("Price must be greater than 0");
      return;
    }

    if (!Number.isInteger(stock) || stock < 0) {
      notify("Stock must be a whole number, 0 or more");
      return;
    }

    if (!product.category.trim()) {
      notify("Category is required");
      return;
    }

    const galleryError = validateGallery((product.gallery || []).map((i) => i.url));
    if (galleryError) {
      notify(galleryError, "error");
      return;
    }

    const payload = {
      name: product.name.trim(),
      price,
      ...payloadFromItems(product.gallery || []),
      category: product.category.trim(),
      description: product.description || "",
      stock
    };

    try {

      if (editMode) {

        await API.put(`/products/${product.id}`, payload);

        notify("Product Updated Successfully");

      } else {

        await API.post("/products", payload);

        notify("Product Added Successfully");

      }

      handleClose();

      getProducts();

    } catch (error) {

      notify(getErrorMessage(error, "Operation Failed"), "error");

    }
  };
 
  const deleteProduct = async (id) => {

    if (!(await confirmAction("Delete this product?", { description: "It will be removed from the store.", confirmLabel: "Delete" }))) return;

    try {

      await API.delete(`/products/${id}`);

      notify("Product Deleted");

      getProducts();

    } catch (error) {

      notify(getErrorMessage(error, "Could not delete the product"), "error");

    }

  }
  const handleEdit = (product) => {
 
    setProduct({
      id: product.id,
      name: product.name || "",
      price: product.price ?? "",
      gallery: itemsFromProduct(product),
      category: product.category || "",
      description: product.description || "",
      stock: product.stock ?? ""
    });
    setEditMode(true);
 
    setOpen(true);
 
  }
 
  const visibleProducts = products
    .filter((p) =>
      (p.name || "").toLowerCase().includes(search.toLowerCase())
    )
    .filter((p) =>
      category === "" || p.category === category
    );
 
  const lowStock = products.filter((p) => p.stock > 0 && p.stock <= 5).length;
  const outOfStock = products.filter((p) => p.stock === 0).length;
 
  return (
 
    <div className="ec-page">
 
      <div className="ec-container">

        <AdminTabs />

 
        {/* Header */}
        <div className="ec-banner">
 
          <div className="ec-banner-main">
            <span className="ec-banner-icon"><Inventory2Icon /></span>
            <div>
              <h1>Product Management</h1>
              <p>Add, edit and organise your store catalogue</p>
            </div>
          </div>
 
          <div className="ec-banner-actions">
            <button className="ec-btn ec-btn-accent" onClick={handleOpen}>
              <AddIcon />
              Add Product
            </button>
          </div>
 
        </div>
 
        {/* Stats */}
        <div className="ec-stats">
          <div className="ec-stat s-info"><small>Total Products</small><strong>{products.length}</strong></div>
          <div className="ec-stat s-warning"><small>Low Stock</small><strong>{lowStock}</strong></div>
          <div className="ec-stat s-danger"><small>Out of Stock</small><strong>{outOfStock}</strong></div>
          <div className="ec-stat s-success"><small>Showing</small><strong>{visibleProducts.length}</strong></div>
        </div>
 
        {/* Filters */}
        <div className="ec-toolbar">
 
          <div className="ec-input-wrap">
            <span className="ec-input-icon"><SearchGlyph size={18} /></span>
            <input
              className="ec-input"
              placeholder="Search Product..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search products"
            />
          </div>
 
          <select
            className="ec-select"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            aria-label="Filter by category"
          >
            <option value="">All Categories</option>
            <option value="Electronics">Electronics</option>
            <option value="Fashion">Fashion</option>
            <option value="Shoes">Shoes</option>
            <option value="Accessories">Accessories</option>
            <option value="Home">Home</option>
            <option value="Furniture">Furniture</option>
          </select>
 
        </div>
 
        {/* Table */}
        <div className="ec-table-card">
 
          <table className="ec-table">
 
            <thead>
 
              <tr>
 
                <th>ID</th>
                <th>Image</th>
                <th>Name</th>
                <th>Category</th>
                <th>Price</th>
                <th>Stock</th>
                <th className="center">Action</th>
 
              </tr>
 
            </thead>
 
            <tbody>
 
              {
                visibleProducts.length === 0 ? (
 
                  <tr>
                    <td colSpan={7} className="ec-table-empty">
                      No products found.
                    </td>
                  </tr>
 
                ) : (
 
                  visibleProducts.map((product) => (
                    <tr key={product.id}>
 
                      <td data-label="ID">{product.id}</td>
 
                      <td data-label="Image">
 
                        <img
                          className="ec-table-thumb"
                          src={optimizeUrl(product.image, 120)}
                          alt={product.name}
                          loading="lazy"
                        />
 
                      </td>
 
                      <td data-label="Name"><strong>{product.name}</strong></td>
 
                      <td data-label="Category">{product.category}</td>
 
                      <td data-label="Price"><strong>₹{inr(product.price)}</strong></td>
 
                      <td data-label="Stock">
 
                        {
                          product.stock === 0 ? (
 
                            <span className="ec-badge ec-badge-danger">Out of Stock</span>
 
                          ) : product.stock <= 5 ? (
 
                            <span className="ec-badge ec-badge-warning">{`Low (${product.stock})`}</span>
 
                          ) : (
 
                            <span className="ec-badge ec-badge-success">{`In Stock (${product.stock})`}</span>
 
                          )
                        }
 
                      </td>
 
                      <td data-label="Action" className="center">
 
                        <div className="ec-row-actions">
 
                          <button
                            className="ec-btn ec-btn-ghost ec-btn-sm"
                            onClick={() => handleEdit(product)}
                          >
                            <EditRoundedIcon />
                            Edit
                          </button>
 
                          <button
                            className="ec-btn ec-btn-danger ec-btn-sm"
                            onClick={() => deleteProduct(product.id)}
                          >
                            <DeleteOutlineRoundedIcon />
                            Delete
                          </button>
 
                        </div>
 
                      </td>
 
                    </tr>
 
                  ))
                )
              }
 
            </tbody>
 
          </table>
 
        </div>
 
      </div>
 
      <Dialog
        className="ec-dialog"
        open={open}
        onClose={handleCancel}
        fullWidth
        maxWidth="sm"
      >
 
        <DialogTitle>
          {editMode ? "Edit Product" : "Add Product"}
        </DialogTitle>
 
        <DialogContent>
 
          <Stack spacing={2} sx={{ mt: 1 }}>
 
            <TextField
              fullWidth
              label="Product Name"
              name="name"
              value={product.name || ''}
              onChange={handleChange}
            />
 
            <TextField
              fullWidth
              label="Price"
              name="price"
              type="number"
              value={product.price ?? ''}
              onChange={handleChange}
            />
 
            <TextField
              fullWidth
              label="Category"
              name="category"
              value={product.category || ''}
              onChange={handleChange}
            />
 
            <GalleryEditor
              value={product.gallery || []}
              onChange={(gallery) => setProduct((p) => ({ ...p, gallery }))}
            />
 
            <TextField
              fullWidth
              label="Description"
              name="description"
              multiline
              rows={3}
              value={product.description || ''}
              onChange={handleChange}
            />
 
            <TextField
              fullWidth
              label="Stock"
              name="stock"
              type="number"
              value={product.stock ?? ''}
              onChange={handleChange}
            />
 
          </Stack>
 
        </DialogContent>
 
        <DialogActions>
 
          <button className="ec-btn ec-btn-ghost" onClick={handleCancel}>
            Cancel
          </button>
 
          <button
            className="ec-btn ec-btn-primary"
            onClick={saveProduct}
          >
            {editMode ? "Update" : "Save"}
          </button>
 
        </DialogActions>
 
      </Dialog>
 
    </div>
 
  );
 
};
 
export default Products;
 