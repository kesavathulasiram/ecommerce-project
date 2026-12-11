import { useEffect, useState } from "react";
import API from "../services/api";

import {
  Container,
  Typography,
  Paper,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  Select,
  MenuItem,
  TextField,
  InputAdornment,
  Box,
  Chip
} from "@mui/material";

import ShoppingCartIcon from "@mui/icons-material/ShoppingCart";
import SearchIcon from "@mui/icons-material/Search";

const AdminOrders = () => {

  const [orders, setOrders] = useState([]);
  const [search, setSearch] = useState("");

  useEffect(() => {
    getOrders();
  }, []);

  const getOrders = async () => {
    try {
      const response = await API.get("/orders");
      setOrders(response.data);
    } catch (error) {
      console.log(error);
    }
  };

  const updateStatus = async (id, status) => {
    try {

      await API.put(`/orders/${id}/status?status=${status}`);

      alert("Order Status Updated");

      getOrders();

    } catch (error) {

      console.log(error);

      alert("Update Failed");

    }
  };

  return (

    <Container sx={{ mt: 4 }}>

      {/* Header */}

      <Paper
        elevation={5}
        sx={{
          p: 3,
          mb: 4,
          borderRadius: 4,
          background: "linear-gradient(90deg,#1565c0,#42a5f5)",
          color: "white"
        }}
      >
        <Box
          sx={{
            display: "flex",
            alignItems: "center"
          }}
        >
          <ShoppingCartIcon
            sx={{
              fontSize: 55,
              mr: 2
            }}
          />

          <Box>

            <Typography
              variant="h4"
              fontWeight="bold"
            >
              Order Management
            </Typography>

            <Typography>
              Manage all customer orders
            </Typography>

          </Box>

        </Box>

      </Paper>

      {/* Search */}

      <TextField
        fullWidth
        placeholder="Search Order ID..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        sx={{ mb: 3 }}
      />                                                            

      {/* Total Orders */}

      <Paper
        elevation={3}
        sx={{
          p: 2,
          mb: 3,
          borderRadius: 3
        }}
      >

        <Typography
          variant="h6"
          fontWeight="bold"
        >
          Total Orders : {orders.length}
        </Typography>

      </Paper>

      {/* Table */}

      <Paper
        elevation={5}
        sx={{
          borderRadius: 4,
          overflow: "hidden"
        }}
      >

        <Table>

          <TableHead
            sx={{
              bgcolor: "#1976d2"
            }}
          >

            <TableRow>

              <TableCell sx={{ color: "white", fontWeight: "bold" }}>
                Order ID
              </TableCell>

              <TableCell sx={{ color: "white", fontWeight: "bold" }}>
                User ID
              </TableCell>

              <TableCell sx={{ color: "white", fontWeight: "bold" }}>
                Amount
              </TableCell>

              <TableCell sx={{ color: "white", fontWeight: "bold" }}>
                Change Status
              </TableCell>

              <TableCell sx={{ color: "white", fontWeight: "bold" }}>
                Current Status
              </TableCell>

            </TableRow>

          </TableHead>

          <TableBody>

            {orders
              .filter((order) =>
                order.id.toString().includes(search)
              )
              .map((order) => (

                <TableRow
                  key={order.id}
                  hover
                  sx={{
                    "&:hover": {
                      backgroundColor: "#f5f5f5"
                    }
                  }}
                >

                  <TableCell>
                    {order.id}
                  </TableCell>

                  <TableCell>
                    {order.userId}
                  </TableCell>

                  <TableCell>
                    ₹{order.totalAmount}
                  </TableCell>

                  <TableCell>

                    <Select
                      size="small"
                      value={order.status}
                      onChange={(e) =>
                        updateStatus(order.id, e.target.value)
                      }
                    >

                      <MenuItem value="PLACED">
                        PLACED
                      </MenuItem>

                      <MenuItem value="SHIPPED">
                        SHIPPED
                      </MenuItem>

                      <MenuItem value="DELIVERED">
                        DELIVERED
                      </MenuItem>

                      <MenuItem value="CANCELLED">
                        CANCELLED
                      </MenuItem>

                    </Select>

                  </TableCell>

                  <TableCell>

                    <Chip
                      label={order.status}
                      color={
                        order.status === "PLACED"
                          ? "primary"
                          : order.status === "SHIPPED"
                            ? "warning"
                            : order.status === "DELIVERED"
                              ? "success"
                              : "error"
                      }
                    />

                  </TableCell>

                </TableRow>

              ))}

          </TableBody>

        </Table>

      </Paper>

    </Container>

  );

};

export default AdminOrders;