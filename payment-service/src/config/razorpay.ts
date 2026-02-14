import Razorpay from "razorpay";
import { config } from "./index";

const razorpayInstance = new Razorpay({
  key_id: config.razorpay.keyId,
  key_secret: config.razorpay.keySecret,
});

export default razorpayInstance;
