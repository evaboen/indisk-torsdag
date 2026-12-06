import {
  collection,
  getDocs,
  addDoc,
  updateDoc,
  arrayUnion,
  arrayRemove,
  doc,
  deleteDoc,
  serverTimestamp,
  query,
  where,
  orderBy,
  onSnapshot,
  Timestamp,
  setDoc,
  getDoc,
} from "firebase/firestore";

import { db } from "./firebase";

export type IArrangement = {
  id: string;
  startTime: string;
  title: string;
  location: string;
  food: string;
  culture: string;
  description: string;
  createdAt: Date;
  createdByEmail: string;
  attendingEmails?: string[];
  notAttendingEmails?: string[];
  guestList?: string[];
};

export type IComment = {
  id: string;
  arrangementID: string;
  createdAt: Timestamp;
  createdBy: string;
  text: string;
};

export type IUserProfile = {
  email: string;
  nickname?: string;
  profilePicture?: string;
  createdAt: Date;
  fcmTokens?: string[];
};

export const fetchData2 = async () => {
  try {
    const querySnapshot = await getDocs(collection(db, "Arrangements"));
    const data = querySnapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));
    console.log(data); // Array of documents from the collection
    return data as IArrangement[];
  } catch (error) {
    console.error("Error fetching data: ", error);
  }
};
export const fetchData = async (userEmail: string) => {
  try {
    const querySnapshot = await getDocs(collection(db, "Arrangements"));

    const data = querySnapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    })) as IArrangement[];

    const filteredArrangements = data.filter((arrangement) => {
      const guestList = arrangement.guestList ?? [];
      console.log(arrangement);
      if (guestList.length === 0) return true;
      return (
        arrangement.createdByEmail === userEmail ||
        (arrangement.guestList ?? []).includes(userEmail)
      );
    });
    return filteredArrangements.sort(
      (a, b) =>
        new Date(b.startTime).getTime() - new Date(a.startTime).getTime(),
    );
  } catch (error) {
    console.error("Error fetching data: ", error);
    return [];
  }
};

export const addArrangement = async (arrangement: IArrangement) => {
  try {
    const docRef = await addDoc(collection(db, "Arrangements"), arrangement);
    console.log("Document written with ID: ", docRef.id);
    // Update the same document with its id
    await updateDoc(docRef, { id: docRef.id });
  } catch (error) {
    console.error("Error adding document: ", error);
  }
};

export const updateArrangement = async (
  arrangementId: string,
  data: Partial<IArrangement>,
) => {
  try {
    const { id, ...updateData } = data;

    await updateDoc(doc(db, "Arrangements", arrangementId), updateData);
  } catch (error) {
    console.error("Error updating arrangement:", error);
    throw error;
  }
};

export const attendArrangement = async (id: string, email: string) => {
  try {
    const docRef = doc(db, "Arrangements", id);

    await updateDoc(docRef, {
      // Add to attending
      attendingEmails: arrayUnion(email),

      // Remove from not attending
      notAttendingEmails: arrayRemove(email),
    });

    console.log(`${email} is attending arrangement ${id}`);
  } catch (error) {
    console.error("Error attending arrangement: ", error);
  }
};

export const notAttendArrangement = async (id: string, email: string) => {
  try {
    const docRef = doc(db, "Arrangements", id);

    await updateDoc(docRef, {
      // Remove from attending
      attendingEmails: arrayRemove(email),

      // Add to not attending
      notAttendingEmails: arrayUnion(email),
    });

    console.log(`${email} is not attending arrangement ${id}`);
  } catch (error) {
    console.error("Error setting not attending arrangement: ", error);
  }
};

export const deleteArrangement = async (id: string) => {
  try {
    const docRef = doc(db, "Arrangements", id);
    await deleteDoc(docRef);
    console.log(`Arrangement ${id} deleted successfully`);
  } catch (error) {
    console.error("Error deleting arrangement: ", error);
  }
};

export const addComment = async (
  arrangementId: string,
  text: string,
  createdBy: string,
) => {
  try {
    await addDoc(collection(db, "comments"), {
      arrangementId,
      text,
      createdBy,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    console.error("Error adding comment:", err);
  }
};

export const subscribeComments = (
  arrangementId: string,
  callback: (comments: any[]) => void,
) => {
  const q = query(
    collection(db, "comments"),
    where("arrangementId", "==", arrangementId),
    orderBy("createdAt", "asc"),
  );

  return onSnapshot(q, (snapshot) => {
    const comments = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));
    callback(comments);
  });
};

export const createOrUpdateUser = async (
  email: string,
  nickname?: string,
  profilePicture?: string,
) => {
  try {
    const userRef = doc(db, "Users", email); // email is the document ID

    await setDoc(
      userRef,
      {
        email,
        nickname,
        profilePicture,
        createdAt: new Date(),
      },
      { merge: true }, // merge keeps old data when updating
    );

    console.log(`User ${email} created/updated`);
  } catch (error) {
    console.error("Error creating/updating user: ", error);
  }
};

export const getUserProfile = async (
  email: string,
): Promise<IUserProfile | null> => {
  try {
    const userRef = doc(db, "Users", email);
    const snap = await getDoc(userRef);

    if (snap.exists()) {
      return snap.data() as IUserProfile;
    } else {
      console.log("No user found for", email);
      return null;
    }
  } catch (err) {
    console.error("Error fetching user:", err);
    return null;
  }
};

export const getAllUsers = async (): Promise<IUserProfile[]> => {
  try {
    const querySnapshot = await getDocs(collection(db, "Users"));

    return querySnapshot.docs.map((doc) => ({
      ...doc.data(),
    })) as IUserProfile[];
  } catch (error) {
    console.error("Error fetching users:", error);
    return [];
  }
};

export const createUserIfNotExists = async (
  email: string,
  nickname?: string,
  profilePicture?: string,
) => {
  try {
    const userRef = doc(db, "Users", email);
    const snap = await getDoc(userRef);

    if (!snap.exists()) {
      await setDoc(userRef, {
        email,
        nickname,
        profilePicture,
        createdAt: new Date(),
      });
      console.log(`User ${email} created`);
    } else {
      console.log(`User ${email} already exists`);
    }
  } catch (error) {
    console.error("Error creating user: ", error);
  }
};
