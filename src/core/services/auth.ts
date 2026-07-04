import { IResponse, OTPType } from '../types';
import api, { AUTH } from './api';

const authService = {
  checkUsers:      (): Promise<IResponse> => api.getNoToken(AUTH.CHECK_USERS),
  createAdmin:     (data: any): Promise<IResponse> => api.postNoToken(AUTH.CREATE_ADMIN, data),
  sendOTP:         (email: string, type: OTPType = 'verification'): Promise<IResponse> => api.postNoToken(AUTH.SEND_OTP, { email, type }),
  verifyOTP:       (email: string, otp: string, type: OTPType = 'verification'): Promise<IResponse> => api.post(AUTH.VERIFY_OTP, { email, otp, type }),
  resendOTP:       (email: string, type: OTPType = 'verification'): Promise<IResponse> => api.post(AUTH.RESEND_VERIFICATION, { email, type }),
  login:           (email: string, password: string): Promise<IResponse> => api.postNoToken(AUTH.LOGIN, { email, password }),
  logout:          (): Promise<IResponse> => api.post(AUTH.LOGOUT),
  forgotPassword:  (email: string): Promise<IResponse> => api.postNoToken(AUTH.FORGOT_PASSWORD, { email }),
  resetPassword:   (data: { otp: string; email: string; new_password: string; confirm_password: string }): Promise<IResponse> => api.post(AUTH.RESET_PASSWORD, data),
  changePassword:  (data: { current_password: string; new_password: string; confirm_password: string }): Promise<IResponse> => api.post(AUTH.CHANGE_PASSWORD, data),
  getCurrentUser:  (): Promise<IResponse> => api.get(AUTH.ME),
};

export default authService;

