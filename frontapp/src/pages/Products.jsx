import { useEffect, useState } from "react";
import API from "../services/api";
import { Chip } from "@mui/material";

import {
  Container,
  Typography,
  Button,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  Paper,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Stack
} from "@mui/material";

import AddIcon from "@mui/icons-material/Add";
import InputAdornment from "@mui/material/InputAdornment";
import SearchIcon from "@mui/icons-material/Search";
import Select from "@mui/material/Select";
import MenuItem from "@mui/material/MenuItem";
import FormControl from "@mui/material/FormControl";
import InputLabel from "@mui/material/InputLabel";

const Products = () => {

  const [products, setProducts] = useState([]);

  const [open, setOpen] = useState(false);

  const [editMode, setEditMode] = useState(false);

  const [search, setSearch] = useState("");

  const [category, setCategory] = useState("");

  const [product, setProduct] = useState({

    name: "",
    price: "",
    image: "",
    category: "",
    description: "",
    stock: ""
  });

  useEffect(() => {
    getProducts();
  }, []);

  const getProducts = async () => {

    try {

      const response = await API.get("/products");

      setProducts(response.data);

    } catch (error) {

      console.log(error);

    }

  };

  const handleOpen = () => {
    setOpen(true);
  };

  const handleClose = () => {

    setOpen(false);

    setEditMode(false);

    setProduct({
      name: "",
      price: "",
      image: "",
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

    try {

      if (editMode) {

        await API.put(`/products/${product.id}`, product);

        alert("Product Updated Successfully");

      } else {

        await API.post("/products", product);

        alert("Product Added Successfully");

      }

      handleClose();

      getProducts();

    } catch (error) {

      console.log(error);

      alert("Operation Failed");

    }

  };

  const deleteProduct = async (id) => {

    if (!window.confirm("Delete this product?")) return;

    try {

      await API.delete(`/products/${id}`);

      alert("Product Deleted");

      getProducts();

    } catch (error) {

      console.log(error);

    }

  }
  const handleEdit = (product) => {

    console.log(product);
    setProduct({
      id: product.id,
      name: product.name || "",
      price: product.price ?? "",
      image: product.image || "",
      category: product.category || "",
      description: product.description || "",
      stock: product.stock ?? ""
    });
    setEditMode(true);

    setOpen(true);

  }
  return (

    <Container sx={{ mt: 4 }}>

      <Typography variant="h4" mb={3}>
        Product Management
      </Typography>

      <Button
        variant="contained"
        color="success"
        startIcon={<AddIcon />}
        sx={{ mb: 3 }}
        onClick={handleOpen}
      >
        Add Product
      </Button>
      <TextField
        fullWidth
        placeholder="Search Product..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        sx={{ mb: 3 }}
        slotProps={{
          input: {
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon />
              </InputAdornment>
            ),
          },
        }}
      />
      <FormControl fullWidth sx={{ mb: 3 }}>
        <InputLabel>Category</InputLabel>

        <Select
          value={category}
          label="Category"
          onChange={(e) => setCategory(e.target.value)}
        >
          <MenuItem value="">All</MenuItem>
          <MenuItem value="Electronics">Electronics</MenuItem>
          <MenuItem value="Fashion">Fashion</MenuItem>
          <MenuItem value="Shoes">Shoes</MenuItem>
          <MenuItem value="Accessories">Accessories</MenuItem>
        </Select>

      </FormControl>
      <Paper>

        <Table>

          <TableHead>

            <TableRow>

              <TableCell>ID</TableCell>
              <TableCell>Image</TableCell>
              <TableCell>Name</TableCell>
              <TableCell>Category</TableCell>
              <TableCell>Price</TableCell>
              <TableCell>Stock</TableCell>
              <TableCell align="center">Action</TableCell>

            </TableRow>

          </TableHead>

          <TableBody>

            {
              products
                .filter((product) =>
                  product.name.toLowerCase().includes(search.toLowerCase())
                )
                .filter((product) =>
                  category === "" || product.category === category
                )
                .map((product) => (
                  <TableRow key={product.id}>

                    <TableCell>{product.id}</TableCell>

                    <TableCell>

                      <img
                        src={product.image}
                        alt={product.name}
                        width="70"
                        height="70"
                        style={{
                          objectFit: "cover",
                          borderRadius: "8px"
                        }}
                      />

                    </TableCell>

                    <TableCell>{product.name}</TableCell>

                    <TableCell>{product.category}</TableCell>

                    <TableCell>₹{product.price}</TableCell>

                    <TableCell>

                      {
                        product.stock === 0 ? (

                          <Chip
                            label="Out of Stock"
                            color="error"
                          />

                        ) : product.stock <= 5 ? (

                          <Chip
                            label={`Low (${product.stock})`}
                            color="warning"
                          />

                        ) : (

                          <Chip
                            label={`In Stock (${product.stock})`}
                            color="success"
                          />

                        )
                      }

                    </TableCell>

                    <TableCell align="center">

                      <Button
                        variant="outlined"
                        color="primary"
                        sx={{ mr: 1 }}
                        onClick={() => handleEdit(product)}
                      >
                        Edit
                      </Button>

                      <Button
                        variant="contained"
                        color="error"
                        onClick={() => deleteProduct(product.id)}
                      >
                        Delete
                      </Button>

                    </TableCell>

                  </TableRow>

                ))
            }

          </TableBody>

        </Table>

      </Paper>

      <Dialog
        open={open}
        onClose={handleClose}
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
              value={product.price || ''}
              onChange={handleChange}
            />

            <TextField
              fullWidth
              label="Category"
              name="category"
              value={product.category || ''}
              onChange={handleChange}
            />

            <TextField
              fullWidth
              label="Image URL"
              name="image"
              value={product.image || ''}
              onChange={handleChange}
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
              value={product.stock || ''}
              onChange={handleChange}
            />

          </Stack>

        </DialogContent>

        <DialogActions>

          <Button onClick={handleClose}>
            Cancel
          </Button>

          <Button
            variant="contained"
            onClick={saveProduct}
          >
            {editMode ? "Update" : "Save"}
          </Button>

        </DialogActions>

      </Dialog>

    </Container>

  );

};

export default Products;