import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  userData: null,
  authChecked: false
};

export const userSlice = createSlice({
  name: "user",
  initialState,
  reducers: {
    setUserData: (state, action) => {
      state.userData = action.payload;
      state.authChecked = true;
    },
    setAuthChecked: (state, action) => {
      state.authChecked = action.payload;
    }
  }
});

export const { setUserData, setAuthChecked } = userSlice.actions;
export default userSlice.reducer;
