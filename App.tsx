import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

const COLORS = {
  bg: '#0b0d12',
  card: '#151922',
  card2: '#1d2330',
  line: '#2a3040',
  text: '#f7f8fa',
  muted: '#9aa2b1',
  accent: '#d8ff54',
  blue: '#72a8ff',
  red: '#ff6b78',
};

const Tab = createBottomTabNavigator();
const todayKey = () => new Date().toISOString().slice(0, 10);
const localDateKey = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
    date.getDate(),
  ).padStart(2, '0')}`;
const currentMonthKey = () => localDateKey(new Date()).slice(0, 7);
const daysBetween = (from: Date, to: Date) =>
  Math.floor((to.setHours(0, 0, 0, 0) - from.setHours(0, 0, 0, 0)) / 86400000);
const billDueDate = (dueDay: number, monthOffset = 0) => {
  const now = new Date();
  const month = now.getMonth() + monthOffset;
  const monthEnd = new Date(now.getFullYear(), month + 1, 0).getDate();
  return new Date(now.getFullYear(), month, Math.min(dueDay, monthEnd));
};
const daysUntilNextBill = (dueDay: number) => {
  const today = new Date();
  const due = billDueDate(dueDay);
  return daysBetween(new Date(today), due) < 0
    ? daysBetween(new Date(today), billDueDate(dueDay, 1))
    : daysBetween(new Date(today), due);
};

type Habit = { id: string; name: string; doneDates: string[] };
type Payday = { id: string; name: string; date: string; amount: number };
type MonthlyBill = { id: string; name: string; dueDay: number; amount?: number; paidMonth?: string };
type SpendingEntry = { id: string; date: string; amount: number; category: string };
type Run = { id: string; date: string; miles: number };
type GarageEntry = { id: string; date: string; mileage: number; work: string };
type Countdown = { id: string; name: string; date: string };
type TarotDraw = { id: string; date: string; card: string; note: string };
type Sale = { id: string; date: string; sales: number; sessions: number };

function useStoredState<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(initial);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(key).then((saved) => {
      if (saved) setValue(JSON.parse(saved));
      setLoaded(true);
    });
  }, [key]);

  useEffect(() => {
    if (loaded) AsyncStorage.setItem(key, JSON.stringify(value));
  }, [key, loaded, value]);

  return [value, setValue] as const;
}

function Screen({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.brand}>REBUILD</Text>
        <Text style={styles.screenTitle}>{title}</Text>
      </View>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

function Card({ children, style }: { children: React.ReactNode; style?: object }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

function Field({
  value,
  onChangeText,
  placeholder,
  numeric = false,
}: {
  value: string;
  onChangeText: (text: string) => void;
  placeholder: string;
  numeric?: boolean;
}) {
  return (
    <TextInput
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor={COLORS.muted}
      keyboardType={numeric ? 'decimal-pad' : 'default'}
      style={styles.input}
    />
  );
}

function AddButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable style={styles.addButton} onPress={onPress}>
      <Ionicons name="add" size={22} color={COLORS.bg} />
      <Text style={styles.addButtonText}>{label}</Text>
    </Pressable>
  );
}

function HomeScreen() {
  const [checkIns, setCheckIns] = useStoredState<string[]>('rebuild.checkins', []);
  const [habits, setHabits] = useStoredState<Habit[]>('rebuild.habits', [
    { id: '1', name: 'Move', doneDates: [] },
    { id: '2', name: 'Read', doneDates: [] },
    { id: '3', name: 'Create', doneDates: [] },
  ]);

  const checkedToday = checkIns.includes(todayKey());
  const streak = useMemo(() => {
    let count = 0;
    const cursor = new Date();
    if (!checkedToday) cursor.setDate(cursor.getDate() - 1);
    while (checkIns.includes(cursor.toISOString().slice(0, 10))) {
      count++;
      cursor.setDate(cursor.getDate() - 1);
    }
    return count;
  }, [checkIns, checkedToday]);

  const days = daysBetween(new Date('2021-01-25T00:00:00'), new Date());

  const toggleCheckIn = () => {
    setCheckIns((old) =>
      old.includes(todayKey()) ? old.filter((date) => date !== todayKey()) : [...old, todayKey()],
    );
  };

  const toggleHabit = (id: string) => {
    setHabits((old) =>
      old.map((habit) =>
        habit.id === id
          ? {
              ...habit,
              doneDates: habit.doneDates.includes(todayKey())
                ? habit.doneDates.filter((date) => date !== todayKey())
                : [...habit.doneDates, todayKey()],
            }
          : habit,
      ),
    );
  };

  const habitStreak = (habit: Habit) => {
    let count = 0;
    const cursor = new Date();
    if (!habit.doneDates.includes(todayKey())) cursor.setDate(cursor.getDate() - 1);
    while (habit.doneDates.includes(cursor.toISOString().slice(0, 10))) {
      count++;
      cursor.setDate(cursor.getDate() - 1);
    }
    return count;
  };

  return (
    <Screen title="Today">
      <Card style={styles.heroCard}>
        <Text style={styles.heroLabel}>DAYS REBUILT</Text>
        <Text style={styles.heroNumber}>{days}</Text>
        <Text style={styles.heroDate}>since January 25, 2021</Text>
      </Card>

      <Card>
        <View style={styles.rowBetween}>
          <View>
            <Text style={styles.sectionTitle}>Daily check-in</Text>
            <Text style={styles.muted}>{streak} day streak</Text>
          </View>
          <Pressable
            style={[styles.checkButton, checkedToday && styles.checkButtonDone]}
            onPress={toggleCheckIn}
          >
            <Ionicons
              name={checkedToday ? 'checkmark' : 'radio-button-off'}
              size={32}
              color={checkedToday ? COLORS.bg : COLORS.accent}
            />
          </Pressable>
        </View>
      </Card>

      <Text style={styles.sectionHeading}>TODAY HABITS</Text>
      {habits.map((habit) => {
        const done = habit.doneDates.includes(todayKey());
        return (
          <Pressable key={habit.id} onPress={() => toggleHabit(habit.id)} style={styles.habitRow}>
            <View style={[styles.habitCircle, done && styles.habitCircleDone]}>
              {done && <Ionicons name="checkmark" size={20} color={COLORS.bg} />}
            </View>
            <Text style={[styles.habitName, done && styles.doneText]}>{habit.name}</Text>
            <Text style={styles.habitStreak}>{habitStreak(habit)} day</Text>
          </Pressable>
        );
      })}
    </Screen>
  );
}

function MoneyScreen() {
  const [paydays, setPaydays] = useStoredState<Payday[]>('rebuild.bills', []);
  const [bills, setBills] = useStoredState<MonthlyBill[]>('rebuild.monthlyBills', [
    { id: 'car-payment', name: 'Car payment', amount: 269.98, dueDay: 26 },
    { id: 'rent', name: 'Rent', amount: 600, dueDay: 3 },
    { id: 'car-insurance', name: 'Car insurance', dueDay: 15 },
  ]);
  const [spending, setSpending] = useStoredState<SpendingEntry[]>('rebuild.spending', []);
  const [billModalOpen, setBillModalOpen] = useState(false);
  const [editingBillId, setEditingBillId] = useState<string | null>(null);
  const [billName, setBillName] = useState('');
  const [billDueDay, setBillDueDay] = useState('');
  const [billAmount, setBillAmount] = useState('');
  const [paydayModalOpen, setPaydayModalOpen] = useState(false);
  const [paydayName, setPaydayName] = useState('');
  const [paydayDate, setPaydayDate] = useState('');
  const [paydayAmount, setPaydayAmount] = useState('');
  const [spendingAmount, setSpendingAmount] = useState('');
  const [spendingCategory, setSpendingCategory] = useState('Gas');

  const sortedPaydays = [...paydays].sort((a, b) => a.date.localeCompare(b.date));
  const sortedBills = [...bills].sort(
    (a, b) => daysUntilNextBill(a.dueDay) - daysUntilNextBill(b.dueDay),
  );
  const today = localDateKey(new Date());
  const weekStart = new Date();
  weekStart.setHours(0, 0, 0, 0);
  weekStart.setDate(weekStart.getDate() - ((weekStart.getDay() + 6) % 7));
  const weekStartKey = localDateKey(weekStart);
  const todaySpending = spending
    .filter((entry) => entry.date === today)
    .reduce((sum, entry) => sum + entry.amount, 0);
  const weekSpending = spending
    .filter((entry) => entry.date >= weekStartKey && entry.date <= today)
    .reduce((sum, entry) => sum + entry.amount, 0);
  const categories = ['Gas', 'Energy drinks', 'Food', 'Store', 'Other'];

  const openBillEditor = (bill?: MonthlyBill) => {
    setEditingBillId(bill?.id ?? null);
    setBillName(bill?.name ?? '');
    setBillDueDay(bill ? String(bill.dueDay) : '');
    setBillAmount(bill?.amount === undefined ? '' : String(bill.amount));
    setBillModalOpen(true);
  };

  const saveBill = () => {
    const dueDay = Number(billDueDay);
    const amountValue = billAmount.trim() ? Number(billAmount) : undefined;
    if (
      !billName.trim() ||
      !Number.isInteger(dueDay) ||
      dueDay < 1 ||
      dueDay > 31 ||
      (billAmount.trim() &&
        (amountValue === undefined || !Number.isFinite(amountValue) || amountValue < 0))
    ) {
      Alert.alert('Check bill details', 'Add a name, due day from 1 to 31, and a valid amount.');
      return;
    }

    setBills((old) => {
      const item: MonthlyBill = {
        id: editingBillId ?? Date.now().toString(),
        name: billName.trim(),
        dueDay,
        ...(amountValue === undefined ? {} : { amount: amountValue }),
        ...(editingBillId
          ? { paidMonth: old.find((bill) => bill.id === editingBillId)?.paidMonth }
          : {}),
      };
      return editingBillId
        ? old.map((bill) => (bill.id === editingBillId ? item : bill))
        : [...old, item];
    });
    setBillModalOpen(false);
  };

  const toggleBillPaid = (bill: MonthlyBill) => {
    const month = currentMonthKey();
    setBills((old) =>
      old.map((item) =>
        item.id === bill.id
          ? { ...item, paidMonth: item.paidMonth === month ? undefined : month }
          : item,
      ),
    );
  };

  const addPayday = () => {
    if (!paydayName.trim() || !paydayDate.trim() || !paydayAmount.trim()) return;
    setPaydays((old) => [
      ...old,
      {
        id: Date.now().toString(),
        name: paydayName.trim(),
        date: paydayDate,
        amount: Number(paydayAmount),
      },
    ]);
    setPaydayName('');
    setPaydayDate('');
    setPaydayAmount('');
    setPaydayModalOpen(false);
  };

  const addSpending = () => {
    const amount = Number(spendingAmount);
    if (!spendingAmount.trim() || !Number.isFinite(amount) || amount <= 0) {
      Alert.alert('Enter an amount', 'Add a spending amount greater than zero.');
      return;
    }
    setSpending((old) => [
      {
        id: Date.now().toString(),
        date: localDateKey(new Date()),
        amount,
        category: spendingCategory,
      },
      ...old,
    ]);
    setSpendingAmount('');
  };

  return (
    <Screen title="Money">
      <View style={styles.rowBetween}>
        <Text style={styles.sectionHeading}>BILLS</Text>
        <Pressable style={styles.smallAddButton} onPress={() => openBillEditor()}>
          <Ionicons name="add" size={20} color={COLORS.bg} />
          <Text style={styles.smallAddButtonText}>Add bill</Text>
        </Pressable>
      </View>
      {sortedBills.map((bill) => {
        const left = daysUntilNextBill(bill.dueDay);
        const paid = bill.paidMonth === currentMonthKey();
        const ordinal =
          bill.dueDay % 100 >= 11 && bill.dueDay % 100 <= 13
            ? 'th'
            : ['th', 'st', 'nd', 'rd'][bill.dueDay % 10] ?? 'th';
        return (
          <View key={bill.id} style={styles.listCard}>
            <Pressable
              style={[styles.billCheck, paid && styles.billCheckPaid]}
              onPress={() => toggleBillPaid(bill)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: paid }}
              accessibilityLabel={`${bill.name} paid this month`}
            >
              {paid && <Ionicons name="checkmark" size={19} color={COLORS.bg} />}
            </Pressable>
            <View style={{ flex: 1 }}>
              <Text style={[styles.itemTitle, paid && styles.doneText]}>{bill.name}</Text>
              <Text style={styles.muted}>
                Due on the {bill.dueDay}{ordinal} · {left === 0 ? 'due today' : `${left} days left`}
              </Text>
            </View>
            <View style={styles.alignRight}>
              <Text style={styles.itemAmount}>
                {bill.amount === undefined ? '—' : `$${bill.amount.toFixed(2)}`}
              </Text>
              <View style={styles.rowActions}>
                <Pressable
                  onPress={() => openBillEditor(bill)}
                  style={styles.iconButton}
                  accessibilityLabel={`Edit ${bill.name}`}
                >
                  <Ionicons name="create-outline" size={20} color={COLORS.blue} />
                </Pressable>
                <Pressable
                  onPress={() =>
                    Alert.alert('Delete bill?', bill.name, [
                      { text: 'Cancel', style: 'cancel' },
                      {
                        text: 'Delete',
                        style: 'destructive',
                        onPress: () => setBills((old) => old.filter((item) => item.id !== bill.id)),
                      },
                    ])
                  }
                  style={styles.iconButton}
                  accessibilityLabel={`Delete ${bill.name}`}
                >
                  <Ionicons name="trash-outline" size={19} color={COLORS.red} />
                </Pressable>
              </View>
            </View>
          </View>
        );
      })}
      {bills.length === 0 && <Text style={styles.empty}>No bills yet</Text>}

      <Text style={styles.sectionHeading}>SPENDING</Text>
      <Card>
        <View style={styles.moneyTotals}>
          <View style={styles.moneyTotal}>
            <Text style={styles.heroLabel}>TODAY</Text>
            <Text style={styles.moneyTotalValue}>${todaySpending.toFixed(2)}</Text>
          </View>
          <View style={styles.moneyTotal}>
            <Text style={styles.heroLabel}>THIS WEEK</Text>
            <Text style={styles.moneyTotalValue}>${weekSpending.toFixed(2)}</Text>
          </View>
        </View>
        <Field value={spendingAmount} onChangeText={setSpendingAmount} placeholder="Amount" numeric />
        <View style={styles.categoryWrap}>
          {categories.map((category) => (
            <Pressable
              key={category}
              onPress={() => setSpendingCategory(category)}
              style={[
                styles.categoryChip,
                spendingCategory === category && styles.categoryChipSelected,
              ]}
            >
              <Text
                style={[
                  styles.categoryChipText,
                  spendingCategory === category && styles.categoryChipTextSelected,
                ]}
              >
                {category}
              </Text>
            </Pressable>
          ))}
        </View>
        <Pressable style={styles.primaryButton} onPress={addSpending}>
          <Text style={styles.primaryButtonText}>Add spending</Text>
        </Pressable>
      </Card>
      {spending.map((entry) => (
        <View key={entry.id} style={styles.listCard}>
          <View style={{ flex: 1 }}>
            <Text style={styles.itemTitle}>{entry.category}</Text>
            <Text style={styles.muted}>{entry.date}</Text>
          </View>
          <Text style={styles.itemAmount}>${entry.amount.toFixed(2)}</Text>
          <Pressable
            onPress={() => setSpending((old) => old.filter((item) => item.id !== entry.id))}
            style={styles.iconButton}
            accessibilityLabel={`Delete ${entry.category} spending`}
          >
            <Ionicons name="trash-outline" size={19} color={COLORS.red} />
          </Pressable>
        </View>
      ))}
      {spending.length === 0 && <Text style={styles.empty}>No spending logged yet</Text>}

      <Text style={styles.sectionHeading}>PAYDAY COUNTDOWN</Text>
      <AddButton label="Add payday" onPress={() => setPaydayModalOpen(true)} />
      {sortedPaydays.map((payday) => {
        const target = new Date(`${payday.date}T00:00:00`);
        const left = daysBetween(new Date(), target);
        return (
          <Pressable
            key={payday.id}
            onLongPress={() =>
              Alert.alert('Remove payday?', payday.name, [
                { text: 'Cancel', style: 'cancel' },
                {
                  text: 'Remove',
                  style: 'destructive',
                  onPress: () => setPaydays((old) => old.filter((item) => item.id !== payday.id)),
                },
              ])
            }
            style={styles.listCard}
          >
            <View style={{ flex: 1 }}>
              <Text style={styles.itemTitle}>{payday.name}</Text>
              <Text style={styles.muted}>{payday.date}</Text>
            </View>
            <View style={styles.alignRight}>
              <Text style={styles.itemAmount}>${payday.amount.toFixed(2)}</Text>
              <Text style={[styles.muted, left < 0 && { color: COLORS.red }]}>
                {left < 0 ? `${Math.abs(left)} days overdue` : `${left} days left`}
              </Text>
            </View>
          </Pressable>
        );
      })}
      {paydays.length === 0 && <Text style={styles.empty}>No payday countdowns yet</Text>}

      <Modal
        visible={billModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setBillModalOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <Card style={styles.modalCard}>
            <Text style={styles.modalTitle}>{editingBillId ? 'Edit bill' : 'Add bill'}</Text>
            <Field value={billName} onChangeText={setBillName} placeholder="Name" />
            <Field value={billDueDay} onChangeText={setBillDueDay} placeholder="Due day (1-31)" numeric />
            <Field value={billAmount} onChangeText={setBillAmount} placeholder="Amount (optional)" numeric />
            <Pressable style={styles.primaryButton} onPress={saveBill}>
              <Text style={styles.primaryButtonText}>
                {editingBillId ? 'Save changes' : 'Add bill'}
              </Text>
            </Pressable>
            <Pressable style={styles.cancelButton} onPress={() => setBillModalOpen(false)}>
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
          </Card>
        </View>
      </Modal>

      <Modal
        visible={paydayModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setPaydayModalOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <Card style={styles.modalCard}>
            <Text style={styles.modalTitle}>Add payday</Text>
            <Field value={paydayName} onChangeText={setPaydayName} placeholder="Name" />
            <Field value={paydayDate} onChangeText={setPaydayDate} placeholder="Date (YYYY-MM-DD)" />
            <Field value={paydayAmount} onChangeText={setPaydayAmount} placeholder="Amount" numeric />
            <Pressable style={styles.primaryButton} onPress={addPayday}>
              <Text style={styles.primaryButtonText}>Add payday</Text>
            </Pressable>
            <Pressable style={styles.cancelButton} onPress={() => setPaydayModalOpen(false)}>
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
          </Card>
        </View>
      </Modal>
    </Screen>
  );
}

function RunsScreen() {
  const [runs, setRuns] = useStoredState<Run[]>('rebuild.runs', []);
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState(todayKey());
  const [miles, setMiles] = useState('');
  const year = new Date().getFullYear();
  const total = runs
    .filter((run) => run.date.startsWith(String(year)))
    .reduce((sum, run) => sum + run.miles, 0);
  const progress = Math.min(total / 365, 1);

  const addRun = () => {
    if (!date.trim() || !miles.trim()) return;
    setRuns((old) => [...old, { id: Date.now().toString(), date, miles: Number(miles) }]);
    setMiles('');
    setOpen(false);
  };

  return (
    <Screen title="Runs">
      <Card>
        <Text style={styles.heroLabel}>{year} MILES</Text>
        <Text style={styles.runNumber}>{total.toFixed(1)}</Text>
        <Text style={styles.muted}>of 365 miles</Text>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
        </View>
        <View style={styles.rowBetween}>
          <Text style={styles.progressText}>{Math.round(progress * 100)}%</Text>
          <Text style={styles.progressText}>
            {Math.max(365 - total, 0).toFixed(1)} miles left
          </Text>
        </View>
      </Card>
      <AddButton label="Log run" onPress={() => setOpen(true)} />
      {[...runs].reverse().map((run) => (
        <Pressable
          key={run.id}
          onLongPress={() =>
            Alert.alert('Remove run?', `${run.miles} miles`, [
              { text: 'Cancel', style: 'cancel' },
              {
                text: 'Remove',
                style: 'destructive',
                onPress: () => setRuns((old) => old.filter((item) => item.id !== run.id)),
              },
            ])
          }
          style={styles.listCard}
        >
          <View>
            <Text style={styles.itemTitle}>{run.miles.toFixed(1)} mi</Text>
            <Text style={styles.muted}>{run.date}</Text>
          </View>
          <Ionicons name="footsteps" size={28} color={COLORS.accent} />
        </Pressable>
      ))}

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <View style={styles.modalBackdrop}>
          <Card style={styles.modalCard}>
            <Text style={styles.modalTitle}>Log run</Text>
            <Field value={date} onChangeText={setDate} placeholder="Date (YYYY-MM-DD)" />
            <Field value={miles} onChangeText={setMiles} placeholder="Miles" numeric />
            <Pressable style={styles.primaryButton} onPress={addRun}>
              <Text style={styles.primaryButtonText}>Log it</Text>
            </Pressable>
            <Pressable style={styles.cancelButton} onPress={() => setOpen(false)}>
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
          </Card>
        </View>
      </Modal>
    </Screen>
  );
}

function GarageScreen() {
  const [entries, setEntries] = useStoredState<GarageEntry[]>('rebuild.garage', []);
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState(todayKey());
  const [mileage, setMileage] = useState('');
  const [work, setWork] = useState('');

  const addEntry = () => {
    if (!date.trim() || !mileage.trim() || !work.trim()) return;
    setEntries((old) => [
      ...old,
      { id: Date.now().toString(), date, mileage: Number(mileage), work: work.trim() },
    ]);
    setMileage('');
    setWork('');
    setOpen(false);
  };

  return (
    <Screen title="Garage">
      <Card style={styles.carCard}>
        <Ionicons name="car-sport" size={36} color={COLORS.accent} />
        <View style={{ marginLeft: 14 }}>
          <Text style={styles.carName}>2013 BMW 528i</Text>
          <Text style={styles.muted}>{entries.length} maintenance entries</Text>
        </View>
      </Card>
      <AddButton label="Add service" onPress={() => setOpen(true)} />
      {[...entries].reverse().map((entry) => (
        <Pressable
          key={entry.id}
          onLongPress={() =>
            Alert.alert('Remove service entry?', entry.work, [
              { text: 'Cancel', style: 'cancel' },
              {
                text: 'Remove',
                style: 'destructive',
                onPress: () => setEntries((old) => old.filter((item) => item.id !== entry.id)),
              },
            ])
          }
          style={styles.listCard}
        >
          <View style={{ flex: 1 }}>
            <Text style={styles.itemTitle}>{entry.work}</Text>
            <Text style={styles.muted}>
              {entry.date} · {entry.mileage.toLocaleString()} mi
            </Text>
          </View>
        </Pressable>
      ))}
      {entries.length === 0 && <Text style={styles.empty}>No service logged</Text>}

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <View style={styles.modalBackdrop}>
          <Card style={styles.modalCard}>
            <Text style={styles.modalTitle}>Add service</Text>
            <Field value={date} onChangeText={setDate} placeholder="Date (YYYY-MM-DD)" />
            <Field value={mileage} onChangeText={setMileage} placeholder="Mileage" numeric />
            <Field value={work} onChangeText={setWork} placeholder="What was done?" />
            <Pressable style={styles.primaryButton} onPress={addEntry}>
              <Text style={styles.primaryButtonText}>Save entry</Text>
            </Pressable>
            <Pressable style={styles.cancelButton} onPress={() => setOpen(false)}>
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
          </Card>
        </View>
      </Modal>
    </Screen>
  );
}

const majorArcana = [
  'The Fool',
  'The Magician',
  'The High Priestess',
  'The Empress',
  'The Emperor',
  'The Hierophant',
  'The Lovers',
  'The Chariot',
  'Strength',
  'The Hermit',
  'Wheel of Fortune',
  'Justice',
  'The Hanged Man',
  'Death',
  'Temperance',
  'The Devil',
  'The Tower',
  'The Star',
  'The Moon',
  'The Sun',
  'Judgement',
  'The World',
];

function MoreScreen() {
  const [countdowns, setCountdowns] = useStoredState<Countdown[]>('rebuild.countdowns', []);
  const [draw, setDraw] = useStoredState<TarotDraw[]>('rebuild.tarot', []);
  const [sales, setSales] = useStoredState<Sale[]>('rebuild.sales', []);
  const [countdownOpen, setCountdownOpen] = useState(false);
  const [countName, setCountName] = useState('');
  const [countDate, setCountDate] = useState('');
  const [dailySales, setDailySales] = useState('');
  const [sessions, setSessions] = useState('');
  const [tarotNote, setTarotNote] = useState('');
  const [drawnCard, setDrawnCard] = useState('');
  const month = todayKey().slice(0, 7);
  const monthSales = sales
    .filter((entry) => entry.date.startsWith(month))
    .reduce((sum, entry) => sum + entry.sales, 0);
  const monthSessions = sales
    .filter((entry) => entry.date.startsWith(month))
    .reduce((sum, entry) => sum + entry.sessions, 0);
  const salesProgress = Math.min(monthSales / 5000, 1);

  const addCountdown = () => {
    if (!countName.trim() || !countDate.trim()) return;
    setCountdowns((old) => [
      ...old,
      { id: Date.now().toString(), name: countName.trim(), date: countDate },
    ]);
    setCountName('');
    setCountDate('');
    setCountdownOpen(false);
  };

  const drawCard = () => {
    const card = majorArcana[Math.floor(Math.random() * majorArcana.length)];
    setDrawnCard(card);
  };

  const saveTarot = () => {
    if (!drawnCard) return;
    setDraw((old) => [
      ...old,
      { id: Date.now().toString(), date: todayKey(), card: drawnCard, note: tarotNote.trim() },
    ]);
    setTarotNote('');
  };

  const saveSale = () => {
    if (!dailySales.trim() || !sessions.trim()) return;
    setSales((old) => [
      ...old,
      { id: Date.now().toString(), date: todayKey(), sales: Number(dailySales), sessions: Number(sessions) },
    ]);
    setDailySales('');
    setSessions('');
  };

  return (
    <Screen title="More">
      <Text style={styles.sectionHeading}>COUNTDOWN BOARD</Text>
      <AddButton label="Add countdown" onPress={() => setCountdownOpen(true)} />
      {[...countdowns]
        .sort((a, b) => a.date.localeCompare(b.date))
        .map((item) => (
          <Pressable
            key={item.id}
            onLongPress={() =>
              Alert.alert('Remove countdown?', item.name, [
                { text: 'Cancel', style: 'cancel' },
                {
                  text: 'Remove',
                  style: 'destructive',
                  onPress: () => setCountdowns((old) => old.filter((entry) => entry.id !== item.id)),
                },
              ])
            }
            style={styles.countdownCard}
          >
            <Text style={styles.countdownNumber}>
              {daysBetween(new Date(), new Date(`${item.date}T00:00:00`))}
            </Text>
            <View style={{ flex: 1, marginLeft: 14 }}>
              <Text style={styles.itemTitle}>{item.name}</Text>
              <Text style={styles.muted}>days left</Text>
            </View>
          </Pressable>
        ))}

      <Text style={styles.sectionHeading}>DAILY TAROT</Text>
      <Card>
        <Text style={styles.tarotCardName}>{drawnCard || 'Draw a card'}</Text>
        <Pressable style={styles.secondaryButton} onPress={drawCard}>
          <Text style={styles.secondaryButtonText}>Draw Major Arcana</Text>
        </Pressable>
        {drawnCard ? (
          <>
            <Field value={tarotNote} onChangeText={setTarotNote} placeholder="One-line note" />
            <Pressable style={styles.primaryButton} onPress={saveTarot}>
              <Text style={styles.primaryButtonText}>Save daily draw</Text>
            </Pressable>
          </>
        ) : null}
      </Card>
      {[...draw].reverse().slice(0, 3).map((item) => (
        <View key={item.id} style={styles.listCard}>
          <View style={{ flex: 1 }}>
            <Text style={styles.itemTitle}>{item.card}</Text>
            <Text style={styles.muted}>{item.note || item.date}</Text>
          </View>
          <Text style={styles.muted}>{item.date.slice(5)}</Text>
        </View>
      ))}

      <Text style={styles.sectionHeading}>STORE TRACKER</Text>
      <Card>
        <Text style={styles.heroLabel}>THIS MONTH</Text>
        <Text style={styles.storeNumber}>${monthSales.toFixed(0)}</Text>
        <Text style={styles.muted}>of $5,000 · {monthSessions} sessions</Text>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${salesProgress * 100}%` }]} />
        </View>
        <View style={styles.rowBetween}>
          <Text style={styles.progressText}>{Math.round(salesProgress * 100)}%</Text>
          <Text style={styles.progressText}>${Math.max(5000 - monthSales, 0).toFixed(0)} left</Text>
        </View>
        <View style={{ height: 12 }} />
        <Field value={dailySales} onChangeText={setDailySales} placeholder="Today's sales" numeric />
        <Field value={sessions} onChangeText={setSessions} placeholder="Today's sessions" numeric />
        <Pressable style={styles.primaryButton} onPress={saveSale}>
          <Text style={styles.primaryButtonText}>Save daily numbers</Text>
        </Pressable>
      </Card>

      <Modal
        visible={countdownOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setCountdownOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <Card style={styles.modalCard}>
            <Text style={styles.modalTitle}>Add countdown</Text>
            <Field value={countName} onChangeText={setCountName} placeholder="Name" />
            <Field value={countDate} onChangeText={setCountDate} placeholder="Date (YYYY-MM-DD)" />
            <Pressable style={styles.primaryButton} onPress={addCountdown}>
              <Text style={styles.primaryButtonText}>Add</Text>
            </Pressable>
            <Pressable style={styles.cancelButton} onPress={() => setCountdownOpen(false)}>
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
          </Card>
        </View>
      </Modal>
    </Screen>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <NavigationContainer>
        <Tab.Navigator
          screenOptions={({ route }) => ({
            headerShown: false,
            tabBarStyle: {
              height: 76,
              paddingTop: 8,
              paddingBottom: 10,
              backgroundColor: '#10131a',
              borderTopColor: COLORS.line,
              borderTopWidth: 1,
            },
            tabBarActiveTintColor: COLORS.accent,
            tabBarInactiveTintColor: COLORS.muted,
            tabBarLabelStyle: { fontSize: 11, fontWeight: '700' },
            tabBarIcon: ({ color, size }) => {
              const icons: Record<string, keyof typeof Ionicons.glyphMap> = {
                Home: 'home',
                Money: 'card',
                Runs: 'footsteps',
                Garage: 'car-sport',
                More: 'ellipsis-horizontal',
              };
              return <Ionicons name={icons[route.name]} size={size} color={color} />;
            },
          })}
        >
          <Tab.Screen name="Home" component={HomeScreen} />
          <Tab.Screen name="Money" component={MoneyScreen} />
          <Tab.Screen name="Runs" component={RunsScreen} />
          <Tab.Screen name="Garage" component={GarageScreen} />
          <Tab.Screen name="More" component={MoreScreen} />
        </Tab.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.bg },
  header: { paddingHorizontal: 20, paddingBottom: 10 },
  brand: { color: COLORS.accent, fontSize: 12, fontWeight: '900', letterSpacing: 3 },
  screenTitle: { color: COLORS.text, fontSize: 32, fontWeight: '900', marginTop: 4 },
  content: { paddingHorizontal: 16, paddingBottom: 32 },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.line,
    padding: 18,
    marginBottom: 12,
  },
  heroCard: { backgroundColor: COLORS.accent, borderColor: COLORS.accent, minHeight: 190, justifyContent: 'center' },
  heroLabel: { color: COLORS.muted, fontSize: 12, fontWeight: '900', letterSpacing: 1.5 },
  heroNumber: { color: COLORS.bg, fontSize: 88, lineHeight: 92, fontWeight: '900' },
  heroDate: { color: '#4b5318', fontSize: 15, fontWeight: '700' },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionTitle: { color: COLORS.text, fontSize: 18, fontWeight: '800' },
  muted: { color: COLORS.muted, fontSize: 14, marginTop: 3 },
  checkButton: {
    width: 62,
    height: 62,
    borderRadius: 31,
    borderWidth: 2,
    borderColor: COLORS.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkButtonDone: { backgroundColor: COLORS.accent, borderColor: COLORS.accent },
  sectionHeading: {
    color: COLORS.muted,
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 1.5,
    marginTop: 18,
    marginBottom: 10,
  },
  habitRow: {
    height: 68,
    backgroundColor: COLORS.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.line,
    marginBottom: 8,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
  },
  habitCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 2,
    borderColor: COLORS.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  habitCircleDone: { backgroundColor: COLORS.accent, borderColor: COLORS.accent },
  habitName: { color: COLORS.text, fontSize: 18, fontWeight: '800', marginLeft: 14, flex: 1 },
  doneText: { color: COLORS.muted, textDecorationLine: 'line-through' },
  habitStreak: { color: COLORS.accent, fontWeight: '800' },
  addButton: {
    height: 54,
    borderRadius: 14,
    backgroundColor: COLORS.accent,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  addButtonText: { color: COLORS.bg, fontSize: 16, fontWeight: '900', marginLeft: 6 },
  smallAddButton: {
    height: 38,
    minWidth: 102,
    borderRadius: 12,
    backgroundColor: COLORS.accent,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  smallAddButtonText: { color: COLORS.bg, fontSize: 14, fontWeight: '900', marginRight: 10 },
  listCard: {
    minHeight: 72,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.line,
    backgroundColor: COLORS.card,
    padding: 14,
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
  },
  itemTitle: { color: COLORS.text, fontSize: 17, fontWeight: '800' },
  itemAmount: { color: COLORS.text, fontSize: 17, fontWeight: '900' },
  alignRight: { alignItems: 'flex-end' },
  rowActions: { flexDirection: 'row', marginTop: 2 },
  iconButton: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 4,
  },
  billCheck: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 2,
    borderColor: COLORS.accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  billCheckPaid: { backgroundColor: COLORS.accent, borderColor: COLORS.accent },
  empty: { color: COLORS.muted, textAlign: 'center', marginTop: 40 },
  moneyTotals: { flexDirection: 'row', marginBottom: 16 },
  moneyTotal: { flex: 1 },
  moneyTotalValue: { color: COLORS.text, fontSize: 26, fontWeight: '900', marginTop: 4 },
  categoryWrap: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -4, marginBottom: 10 },
  categoryChip: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.line,
    backgroundColor: COLORS.card2,
    marginHorizontal: 4,
    marginBottom: 8,
  },
  categoryChipSelected: { backgroundColor: COLORS.accent, borderColor: COLORS.accent },
  categoryChipText: { color: COLORS.muted, fontSize: 13, fontWeight: '800' },
  categoryChipTextSelected: { color: COLORS.bg },
  input: {
    height: 54,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.line,
    backgroundColor: COLORS.card2,
    color: COLORS.text,
    fontSize: 16,
    paddingHorizontal: 14,
    marginBottom: 10,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.78)',
    justifyContent: 'center',
    padding: 18,
  },
  modalCard: { marginBottom: 0 },
  modalTitle: { color: COLORS.text, fontSize: 24, fontWeight: '900', marginBottom: 14 },
  primaryButton: {
    height: 52,
    borderRadius: 12,
    backgroundColor: COLORS.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonText: { color: COLORS.bg, fontSize: 16, fontWeight: '900' },
  cancelButton: { height: 44, alignItems: 'center', justifyContent: 'center' },
  cancelText: { color: COLORS.muted, fontWeight: '700' },
  runNumber: { color: COLORS.text, fontSize: 64, lineHeight: 68, fontWeight: '900', marginTop: 5 },
  progressTrack: {
    height: 12,
    borderRadius: 6,
    backgroundColor: COLORS.card2,
    overflow: 'hidden',
    marginTop: 16,
  },
  progressFill: { height: '100%', borderRadius: 6, backgroundColor: COLORS.accent },
  progressText: { color: COLORS.muted, fontSize: 13, fontWeight: '800', marginTop: 8 },
  carCard: { flexDirection: 'row', alignItems: 'center' },
  carName: { color: COLORS.text, fontSize: 21, fontWeight: '900' },
  countdownCard: {
    minHeight: 84,
    borderRadius: 14,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.line,
    marginBottom: 8,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  countdownNumber: { color: COLORS.accent, fontSize: 44, fontWeight: '900', width: 70, textAlign: 'center' },
  tarotCardName: { color: COLORS.text, fontSize: 28, fontWeight: '900', textAlign: 'center', marginBottom: 14 },
  secondaryButton: {
    height: 52,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: COLORS.accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  secondaryButtonText: { color: COLORS.accent, fontSize: 16, fontWeight: '900' },
  storeNumber: { color: COLORS.text, fontSize: 52, lineHeight: 58, fontWeight: '900', marginTop: 4 },
});
