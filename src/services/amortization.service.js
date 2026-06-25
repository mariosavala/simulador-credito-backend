class AmortizationService {
  // French amortization (fixed payment)
  calculateFrench(amount, installments, annualRate, insuranceMonthlyRate, startDate) {
    const monthlyRate = annualRate / 100 / 12;
    const insuranceDailyRate = (insuranceMonthlyRate / 100) / 30;
    
    // Calculate fixed payment
    const factor = Math.pow(1 + monthlyRate, installments);
    const fixedPayment = amount * (monthlyRate * factor) / (factor - 1);
    
    let balance = amount;
    let currentDate = new Date(startDate);
    currentDate.setHours(0, 0, 0, 0);
    const table = [];
    
    for (let i = 1; i <= installments; i++) {
      const paymentDate = this.nextSameDay(currentDate);
      const days = this.daysBetween(currentDate, paymentDate);
      
      let interest = balance * (monthlyRate / 30) * days;
      interest = this.round2(interest);
      
      let insurance = balance * insuranceDailyRate * days;
      insurance = this.round2(insurance);
      
      let capital = fixedPayment - interest - insurance;
      capital = this.round2(capital);
      
      // Adjust last payment
      if (i === installments) {
        capital = balance;
        const actualPayment = capital + interest + insurance;
        // Use actual payment for last row
        const finalRow = {
          num: i,
          date: paymentDate,
          rate: annualRate,
          days: days,
          capital: this.round2(capital),
          interest: interest,
          insurance: insurance,
          payment: this.round2(actualPayment),
          balance: 0
        };
        table.push(finalRow);
        break;
      }
      
      let newBalance = this.round2(balance - capital);
      if (newBalance < 0) newBalance = 0;
      
      table.push({
        num: i,
        date: paymentDate,
        rate: annualRate,
        days: days,
        capital: capital,
        interest: interest,
        insurance: insurance,
        payment: this.round2(fixedPayment),
        balance: newBalance
      });
      
      balance = newBalance;
      currentDate = paymentDate;
      
      if (balance <= 0) break;
    }
    
    return table;
  }
  
  // German amortization (decreasing payment)
  calculateGerman(amount, installments, annualRate, insuranceMonthlyRate, startDate) {
    const monthlyRate = annualRate / 100 / 12;
    const insuranceDailyRate = (insuranceMonthlyRate / 100) / 30;
    const constantCapital = amount / installments;
    
    let balance = amount;
    let currentDate = new Date(startDate);
    currentDate.setHours(0, 0, 0, 0);
    const table = [];
    
    for (let i = 1; i <= installments; i++) {
      const paymentDate = this.nextSameDay(currentDate);
      const days = this.daysBetween(currentDate, paymentDate);
      
      let interest = balance * (monthlyRate / 30) * days;
      interest = this.round2(interest);
      
      let insurance = balance * insuranceDailyRate * days;
      insurance = this.round2(insurance);
      
      let capital = (i === installments) ? balance : this.round2(constantCapital);
      if (capital > balance) capital = balance;
      
      const payment = this.round2(interest + insurance + capital);
      let newBalance = this.round2(balance - capital);
      if (newBalance < 0) newBalance = 0;
      
      table.push({
        num: i,
        date: paymentDate,
        rate: annualRate,
        days: days,
        capital: capital,
        interest: interest,
        insurance: insurance,
        payment: payment,
        balance: newBalance
      });
      
      balance = newBalance;
      currentDate = paymentDate;
      
      if (balance <= 0) break;
    }
    
    return table;
  }
  
  nextSameDay(date) {
    const newDate = new Date(date);
    const originalDay = date.getDate();
    newDate.setMonth(newDate.getMonth() + 1);
    if (newDate.getDate() !== originalDay) {
      newDate.setDate(0);
    }
    return newDate;
  }
  
  daysBetween(date1, date2) {
    const diff = (date2.getTime() - date1.getTime()) / (1000 * 60 * 60 * 24);
    return Math.round(diff);
  }
  
  round2(num) {
    return Math.round(num * 100) / 100;
  }
  
  // Get summary totals
  getSummary(table) {
    const totalCapital = this.round2(table.reduce((sum, row) => sum + row.capital, 0));
    const totalInterest = this.round2(table.reduce((sum, row) => sum + row.interest, 0));
    const totalInsurance = this.round2(table.reduce((sum, row) => sum + row.insurance, 0));
    const totalPayment = this.round2(table.reduce((sum, row) => sum + row.payment, 0));
    
    return { totalCapital, totalInterest, totalInsurance, totalPayment };
  }
}

module.exports = new AmortizationService();