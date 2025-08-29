const nodemailer = require('nodemailer');
const fs = require('fs-extra');
const path = require('path');

class NotificationService {
  constructor() {
    this.transporter = null;
    this.initializeEmailService();
  }

           // Initialize email service
         initializeEmailService() {
           // For development, use a test email service
           // In production, configure with real SMTP settings
           this.transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: process.env.SMTP_PORT || 587,
      secure: false, // true for 465, false for other ports
      auth: {
        user: process.env.SMTP_USER || 'your-email@gmail.com',
        pass: process.env.SMTP_PASS || 'your-app-password'
      }
    });
  }

  // Send email notification
  async sendEmailNotification(to, subject, htmlContent, textContent = '') {
    try {
      if (!this.transporter) {
        console.log('Email service not configured, skipping email notification');
        return { success: false, message: 'Email service not configured' };
      }

      const mailOptions = {
        from: process.env.SMTP_FROM || 'Photographers Creative Hub <noreply@photographershub.com>',
        to: to,
        subject: subject,
        html: htmlContent,
        text: textContent
      };

      const result = await this.transporter.sendMail(mailOptions);
      console.log('Email notification sent:', result.messageId);
      return { success: true, messageId: result.messageId };
    } catch (error) {
      console.error('Email notification failed:', error);
      return { success: false, error: error.message };
    }
  }

  // Generate email templates
  generateEmailTemplate(type, data) {
    const templates = {
      projectUpdate: {
        subject: `Project Update: ${data.projectTitle}`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #333;">Project Update</h2>
            <p>Hello ${data.recipientName},</p>
            <p>Your project <strong>${data.projectTitle}</strong> has been updated.</p>
            <div style="background: #f5f5f5; padding: 15px; border-radius: 5px; margin: 20px 0;">
              <h3>Update Details:</h3>
              <p><strong>Status:</strong> ${data.status}</p>
              <p><strong>Message:</strong> ${data.message}</p>
              <p><strong>Updated by:</strong> ${data.updatedBy}</p>
              <p><strong>Date:</strong> ${new Date().toLocaleDateString()}</p>
            </div>
            <a href="${data.projectUrl}" style="background: #007bff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">View Project</a>
            <p style="margin-top: 20px; color: #666;">Best regards,<br>Photographers Creative Hub Team</p>
          </div>
        `
      },
      newMessage: {
        subject: `New Message: ${data.projectTitle}`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #333;">New Message</h2>
            <p>Hello ${data.recipientName},</p>
            <p>You have received a new message for project <strong>${data.projectTitle}</strong>.</p>
            <div style="background: #f5f5f5; padding: 15px; border-radius: 5px; margin: 20px 0;">
              <h3>Message from ${data.senderName}:</h3>
              <p style="font-style: italic;">"${data.message}"</p>
              <p><strong>Date:</strong> ${new Date().toLocaleDateString()}</p>
            </div>
            <a href="${data.projectUrl}" style="background: #007bff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">Reply to Message</a>
            <p style="margin-top: 20px; color: #666;">Best regards,<br>Photographers Creative Hub Team</p>
          </div>
        `
      },
      fileUpload: {
        subject: `New Files Uploaded: ${data.projectTitle}`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #333;">New Files Uploaded</h2>
            <p>Hello ${data.recipientName},</p>
            <p>New files have been uploaded to project <strong>${data.projectTitle}</strong>.</p>
            <div style="background: #f5f5f5; padding: 15px; border-radius: 5px; margin: 20px 0;">
              <h3>Upload Details:</h3>
              <p><strong>Files:</strong> ${data.fileCount} new file(s)</p>
              <p><strong>Uploaded by:</strong> ${data.uploadedBy}</p>
              <p><strong>Date:</strong> ${new Date().toLocaleDateString()}</p>
              ${data.description ? `<p><strong>Description:</strong> ${data.description}</p>` : ''}
            </div>
            <a href="${data.projectUrl}" style="background: #007bff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">View Files</a>
            <p style="margin-top: 20px; color: #666;">Best regards,<br>Photographers Creative Hub Team</p>
          </div>
        `
      },
      invoiceUpdate: {
        subject: `Invoice Update: ${data.projectTitle}`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #333;">Invoice Update</h2>
            <p>Hello ${data.recipientName},</p>
            <p>There's an update regarding the invoice for project <strong>${data.projectTitle}</strong>.</p>
            <div style="background: #f5f5f5; padding: 15px; border-radius: 5px; margin: 20px 0;">
              <h3>Invoice Details:</h3>
              <p><strong>Amount:</strong> $${data.amount}</p>
              <p><strong>Status:</strong> ${data.status}</p>
              <p><strong>Due Date:</strong> ${data.dueDate}</p>
              <p><strong>Description:</strong> ${data.description}</p>
            </div>
            <a href="${data.invoiceUrl}" style="background: #007bff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">View Invoice</a>
            <p style="margin-top: 20px; color: #666;">Best regards,<br>Photographers Creative Hub Team</p>
          </div>
        `
      }
    };

    return templates[type] || null;
  }

  // Send project update notification
  async sendProjectUpdateNotification(project, updateData, recipient) {
    const template = this.generateEmailTemplate('projectUpdate', {
      recipientName: recipient.name,
      projectTitle: project.title,
      status: updateData.status,
      message: updateData.message,
      updatedBy: updateData.updatedBy,
      projectUrl: `${process.env.FRONTEND_URL || 'http://localhost:3001'}/projects/${project.id}`
    });

    if (template) {
      return await this.sendEmailNotification(
        recipient.email,
        template.subject,
        template.html
      );
    }
  }

  // Send new message notification
  async sendNewMessageNotification(project, message, sender, recipient) {
    const template = this.generateEmailTemplate('newMessage', {
      recipientName: recipient.name,
      projectTitle: project.title,
      senderName: sender.name,
      message: message.message,
      projectUrl: `${process.env.FRONTEND_URL || 'http://localhost:3001'}/projects/${project.id}`
    });

    if (template) {
      return await this.sendEmailNotification(
        recipient.email,
        template.subject,
        template.html
      );
    }
  }

  // Send file upload notification
  async sendFileUploadNotification(project, uploadData, recipient) {
    const template = this.generateEmailTemplate('fileUpload', {
      recipientName: recipient.name,
      projectTitle: project.title,
      fileCount: uploadData.fileCount,
      uploadedBy: uploadData.uploadedBy,
      description: uploadData.description,
      projectUrl: `${process.env.FRONTEND_URL || 'http://localhost:3001'}/projects/${project.id}`
    });

    if (template) {
      return await this.sendEmailNotification(
        recipient.email,
        template.subject,
        template.html
      );
    }
  }

  // Send invoice update notification
  async sendInvoiceUpdateNotification(project, invoice, recipient) {
    const template = this.generateEmailTemplate('invoiceUpdate', {
      recipientName: recipient.name,
      projectTitle: project.title,
      amount: invoice.amount,
      status: invoice.status,
      dueDate: new Date(invoice.dueDate).toLocaleDateString(),
      description: invoice.description,
      invoiceUrl: `${process.env.FRONTEND_URL || 'http://localhost:3001'}/invoices/${invoice.id}`
    });

    if (template) {
      return await this.sendEmailNotification(
        recipient.email,
        template.subject,
        template.html
      );
    }
  }

  // Create in-app notification
  createInAppNotification(userId, type, title, message, data = {}) {
    const notification = {
      id: Date.now() + Math.random(),
      userId: userId,
      type: type, // 'project_update', 'new_message', 'file_upload', 'invoice_update'
      title: title,
      message: message,
      data: data,
      read: false,
      createdAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString() // 30 days
    };

    return notification;
  }

  // Mark notification as read
  markNotificationAsRead(notificationId, userId) {
    // This would typically update the database
    return { success: true, message: 'Notification marked as read' };
  }

  // Get user notifications
  getUserNotifications(userId, limit = 50, offset = 0) {
    // This would typically fetch from database
    return [];
  }

  // Delete expired notifications
  async cleanupExpiredNotifications() {
    const now = new Date().toISOString();
    // This would typically delete from database where expiresAt < now
    console.log('Cleaning up expired notifications');
  }
}

module.exports = new NotificationService();
